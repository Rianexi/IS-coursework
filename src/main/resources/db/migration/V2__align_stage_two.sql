-- Stage 2 names and signatures are preserved. All participant FKs reference UserOrganization.
CREATE OR REPLACE FUNCTION register_object(
    p_admin_id INT, p_name VARCHAR, p_inventory_number VARCHAR,
    p_discoverer_id INT, p_organization_id INT
) RETURNS INT LANGUAGE plpgsql AS $$
DECLARE
    discoverer_membership INT;
    new_object_id INT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM "User" WHERE id=p_admin_id AND role='ADMIN' AND active) THEN
        RAISE EXCEPTION 'Недостаточно прав';
    END IF;
    SELECT m.id INTO STRICT discoverer_membership
    FROM "UserOrganization" m JOIN "User" u ON u.id=m.user_id
    WHERE m.user_id=p_discoverer_id AND m.organization_id=p_organization_id
      AND u.role='PALEONTOLOGIST';
    INSERT INTO "PaleontologicalObject"
        (name, inventory_number, responsible_user_organization_id, current_user_organization_id)
    VALUES (p_name, p_inventory_number, discoverer_membership, discoverer_membership)
    RETURNING id INTO new_object_id;
    INSERT INTO "ObjectDiscovery" (object_id, discovered_by_user_organization_id)
    VALUES (new_object_id, discoverer_membership);
    RETURN new_object_id;
END;
$$;

CREATE OR REPLACE FUNCTION register_movement(
    p_object_id INT, p_destination_id INT, p_admin_id INT, p_reason TEXT
) RETURNS INT LANGUAGE plpgsql AS $$
DECLARE
    source_id INT;
    initiator_id INT;
    new_movement_id INT;
BEGIN
    SELECT m.id INTO initiator_id
    FROM "UserOrganization" m JOIN "User" u ON u.id=m.user_id
    WHERE u.id=p_admin_id AND u.role='ADMIN' AND u.active ORDER BY m.id LIMIT 1;
    SELECT current_user_organization_id INTO source_id
    FROM "PaleontologicalObject" WHERE id=p_object_id AND status<>'ARCHIVED' FOR UPDATE;
    IF NOT FOUND OR NOT EXISTS (
        SELECT 1 FROM "UserOrganization" src
        JOIN "UserOrganization" dst ON dst.id=p_destination_id
        WHERE src.id=source_id AND src.organization_id<>dst.organization_id
    ) THEN
        RAISE EXCEPTION 'Некорректное перемещение';
    END IF;
    IF initiator_id IS NULL THEN
        -- An assigned restorer can initiate only the return to the original sender.
        SELECT m.id INTO STRICT initiator_id
        FROM "UserOrganization" m JOIN "User" u ON u.id=m.user_id
        JOIN "Restoration" r ON r.restorer_user_organization_id=m.id
        WHERE m.id=source_id AND u.id=p_admin_id AND u.role='RESTORER' AND u.active
          AND r.object_id=p_object_id AND r.status='COMPLETED' AND r.return_movement_id IS NULL
          AND r.organization_user_organization_id=p_destination_id;
    END IF;
    IF EXISTS (SELECT 1 FROM "Movement" WHERE object_id=p_object_id AND status IN ('CREATED','IN_TRANSIT')) THEN
        RAISE EXCEPTION 'У объекта уже есть активное перемещение';
    END IF;
    INSERT INTO "Movement" (object_id, source_user_organization_id, destination_user_organization_id,
        initiated_by_user_organization_id, reason)
    VALUES (p_object_id, source_id, p_destination_id, initiator_id, p_reason)
    RETURNING id INTO new_movement_id;
    RETURN new_movement_id;
END;
$$;

CREATE OR REPLACE FUNCTION update_object_location() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.status='IN_TRANSIT' AND OLD.status='CREATED' THEN
        UPDATE "PaleontologicalObject" SET status='IN_TRANSFER', updated_at=NOW() WHERE id=NEW.object_id;
    ELSIF NEW.status='RECEIVED' AND OLD.status='IN_TRANSIT' THEN
        UPDATE "PaleontologicalObject"
        SET current_user_organization_id=NEW.destination_user_organization_id,
            status='IN_STORAGE', updated_at=NOW()
        WHERE id=NEW.object_id;
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_movement_location ON "Movement";
CREATE TRIGGER trg_movement_location AFTER UPDATE OF status ON "Movement"
FOR EACH ROW EXECUTE FUNCTION update_object_location();

ALTER TABLE "ChangeRequest" ADD COLUMN old_value TEXT,
    ADD COLUMN reviewed_old_value TEXT, ADD COLUMN review_comment TEXT;
ALTER TABLE "AuditLog" ADD COLUMN before_data JSONB, ADD COLUMN after_data JSONB;
ALTER TABLE "Restoration" ADD COLUMN verified_at TIMESTAMP,
    ADD COLUMN incoming_movement_id INTEGER REFERENCES "Movement"(id),
    ADD COLUMN return_movement_id INTEGER REFERENCES "Movement"(id);
ALTER TABLE "ObjectMedia" ADD COLUMN restoration_id INTEGER REFERENCES "Restoration"(id);
ALTER TABLE "ObjectMedia" ADD COLUMN original_name VARCHAR(200), ADD COLUMN content_type VARCHAR(100),
    ADD COLUMN content BYTEA;

CREATE TABLE "DiscoverySubmission" (
    id SERIAL PRIMARY KEY,
    author_membership_id INTEGER NOT NULL REFERENCES "UserOrganization"(id),
    payload JSONB NOT NULL,
    object_id INTEGER UNIQUE REFERENCES "PaleontologicalObject"(id),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE SEQUENCE inventory_serial;
CREATE UNIQUE INDEX one_active_movement ON "Movement"(object_id) WHERE status IN ('CREATED','IN_TRANSIT');
CREATE UNIQUE INDEX one_open_restoration_request ON "RestorationRequest"(object_id) WHERE status='CREATED';

CREATE OR REPLACE FUNCTION audit_operation() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO "AuditLog" (user_id, action, entity_type, entity_id, before_data, after_data)
    VALUES (NULLIF(current_setting('app.user_id', TRUE), '')::INT, TG_OP, TG_TABLE_NAME, NEW.id,
        CASE WHEN TG_OP='UPDATE' THEN to_jsonb(OLD)-'password_hash'-'content' END,
        to_jsonb(NEW)-'password_hash'-'content');
    RETURN NEW;
END;
$$;
CREATE TRIGGER trg_audit_discovery AFTER INSERT OR UPDATE ON "ObjectDiscovery" FOR EACH ROW EXECUTE FUNCTION audit_operation();
CREATE TRIGGER trg_audit_media AFTER INSERT OR UPDATE ON "ObjectMedia" FOR EACH ROW EXECUTE FUNCTION audit_operation();
CREATE TRIGGER trg_audit_request AFTER INSERT OR UPDATE ON "RestorationRequest" FOR EACH ROW EXECUTE FUNCTION audit_operation();
CREATE TRIGGER trg_audit_submission AFTER INSERT OR UPDATE ON "DiscoverySubmission" FOR EACH ROW EXECUTE FUNCTION audit_operation();
CREATE TRIGGER trg_audit_user AFTER INSERT OR UPDATE ON "User" FOR EACH ROW EXECUTE FUNCTION audit_operation();
CREATE TRIGGER trg_audit_organization AFTER INSERT OR UPDATE ON "Organization" FOR EACH ROW EXECUTE FUNCTION audit_operation();
CREATE TRIGGER trg_audit_membership AFTER INSERT OR UPDATE ON "UserOrganization" FOR EACH ROW EXECUTE FUNCTION audit_operation();
