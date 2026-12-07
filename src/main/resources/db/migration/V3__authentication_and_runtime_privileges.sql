ALTER TABLE "User" ADD COLUMN auth_version BIGINT NOT NULL DEFAULT 0;

CREATE FUNCTION bump_auth_version() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.auth_version := OLD.auth_version;
    IF ROW(NEW.password_hash, NEW.active, NEW.login, NEW.role)
       IS DISTINCT FROM ROW(OLD.password_hash, OLD.active, OLD.login, OLD.role) THEN
        NEW.auth_version := OLD.auth_version + 1;
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER trg_auth_version BEFORE UPDATE ON "User"
FOR EACH ROW EXECUTE FUNCTION bump_auth_version();

-- The trigger can append audit entries; the application cannot rewrite the log.
ALTER FUNCTION audit_operation() SECURITY DEFINER;
ALTER FUNCTION audit_operation() SET search_path = public, pg_temp;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='paleo_app') THEN
        GRANT USAGE ON SCHEMA public TO paleo_app;
        GRANT SELECT ON ALL TABLES IN SCHEMA public TO paleo_app;
        GRANT INSERT, UPDATE ON "User", "Organization", "UserOrganization", "PaleontologicalObject",
            "ObjectDiscovery", "Movement", "Restoration", "RestorationRequest", "ChangeRequest",
            "ObjectMedia", "DiscoverySubmission" TO paleo_app;
        GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO paleo_app;
        GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO paleo_app;
        REVOKE ALL ON flyway_schema_history FROM paleo_app;
        REVOKE ALL ON "AuditLog" FROM paleo_app;
        GRANT SELECT ON "AuditLog" TO paleo_app;
    END IF;
END;
$$;
