CREATE TYPE user_role AS ENUM (
    'PALEONTOLOGIST', 'MUSEUM_EMPLOYEE', 'RESTORER', 'ADMIN'
);

CREATE TYPE organization_type AS ENUM (
    'MUSEUM', 'RESEARCH_INSTITUTE', 'UNIVERSITY',
    'PALEONTOLOGY_CENTER', 'RESTORATION_LAB',
    'CENTRAL_ORGANIZATION', 'OTHER'
);

CREATE TYPE object_status AS ENUM (
    'REGISTERED', 'IN_STORAGE', 'IN_TRANSFER',
    'ON_RESTORATION', 'RETURNING', 'ARCHIVED'
);

CREATE TYPE movement_status AS ENUM (
    'CREATED', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED'
);

CREATE TYPE restoration_request_status AS ENUM (
    'CREATED', 'APPROVED', 'REJECTED', 'CANCELLED'
);

CREATE TYPE restoration_status AS ENUM (
    'WAITING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'
);

CREATE TYPE change_request_status AS ENUM (
    'CREATED', 'APPROVED', 'REJECTED'
);

CREATE TYPE media_type AS ENUM (
    'PHOTO', 'DOCUMENT', 'OTHER'
);

CREATE TABLE "User" (
    id SERIAL PRIMARY KEY,
    login VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    role user_role NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE "Organization" (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type organization_type NOT NULL,
    address VARCHAR(500),
    contact_information VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE "UserOrganization" (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES "User"(id),
    organization_id INTEGER NOT NULL
        REFERENCES "Organization"(id),
    position VARCHAR(150) NOT NULL,
    UNIQUE (user_id, organization_id)
);

CREATE TABLE "PaleontologicalObject" (
    id SERIAL PRIMARY KEY,
    inventory_number VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    taxon VARCHAR(255),
    condition TEXT,
    status object_status NOT NULL DEFAULT 'REGISTERED',
    responsible_user_organization_id INTEGER NOT NULL
        REFERENCES "UserOrganization"(id),
    current_user_organization_id INTEGER NOT NULL
        REFERENCES "UserOrganization"(id),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE "ObjectDiscovery" (
    id SERIAL PRIMARY KEY,
    object_id INTEGER NOT NULL UNIQUE
        REFERENCES "PaleontologicalObject"(id),
    discovered_by_user_organization_id INTEGER NOT NULL
        REFERENCES "UserOrganization"(id),
    discovery_date DATE,
    latitude DECIMAL(9,6),
    longitude DECIMAL(9,6),
    discovery_location VARCHAR(500),
    discovery_description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),

    CHECK (latitude BETWEEN -90 AND 90),
    CHECK (longitude BETWEEN -180 AND 180),
    CHECK (
        (latitude IS NULL AND longitude IS NULL)
        OR
        (latitude IS NOT NULL AND longitude IS NOT NULL)
    )
);

CREATE TABLE "ObjectMedia" (
    id SERIAL PRIMARY KEY,
    object_id INTEGER NOT NULL
        REFERENCES "PaleontologicalObject"(id),
    media_type media_type NOT NULL,
    file_url VARCHAR(1000) NOT NULL,
    uploaded_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE "Movement" (
    id SERIAL PRIMARY KEY,
    object_id INTEGER NOT NULL
        REFERENCES "PaleontologicalObject"(id),
    source_user_organization_id INTEGER NOT NULL
        REFERENCES "UserOrganization"(id),
    destination_user_organization_id INTEGER NOT NULL
        REFERENCES "UserOrganization"(id),
    initiated_by_user_organization_id INTEGER NOT NULL
        REFERENCES "UserOrganization"(id),
    received_by_user_organization_id INTEGER
        REFERENCES "UserOrganization"(id),
    sent_at TIMESTAMP,
    received_at TIMESTAMP,
    reason TEXT NOT NULL,
    status movement_status NOT NULL DEFAULT 'CREATED',
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),

    CHECK (
        source_user_organization_id <>
        destination_user_organization_id
    ),
    CHECK (
        received_at IS NULL
        OR (sent_at IS NOT NULL AND received_at >= sent_at)
    ),
    CHECK (
        status <> 'RECEIVED'
        OR (
            received_by_user_organization_id IS NOT NULL
            AND sent_at IS NOT NULL
            AND received_at IS NOT NULL
        )
    )
);

CREATE TABLE "RestorationRequest" (
    id SERIAL PRIMARY KEY,
    object_id INTEGER NOT NULL
        REFERENCES "PaleontologicalObject"(id),
    requested_by_user_organization_id INTEGER NOT NULL
        REFERENCES "UserOrganization"(id),
    reviewed_by_user_organization_id INTEGER
        REFERENCES "UserOrganization"(id),
    restorer_user_organization_id INTEGER
        REFERENCES "UserOrganization"(id),
    reason TEXT NOT NULL,
    status restoration_request_status
        NOT NULL DEFAULT 'CREATED',
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    reviewed_at TIMESTAMP
);

CREATE TABLE "Restoration" (
    id SERIAL PRIMARY KEY,
    request_id INTEGER NOT NULL UNIQUE
        REFERENCES "RestorationRequest"(id),
    object_id INTEGER NOT NULL
        REFERENCES "PaleontologicalObject"(id),
    restorer_user_organization_id INTEGER NOT NULL
        REFERENCES "UserOrganization"(id),
    organization_user_organization_id INTEGER NOT NULL
        REFERENCES "UserOrganization"(id),
    initial_condition TEXT NOT NULL,
    performed_work TEXT,
    result TEXT,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    status restoration_status NOT NULL DEFAULT 'WAITING',
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),

    CHECK (
        completed_at IS NULL
        OR (
            started_at IS NOT NULL
            AND completed_at >= started_at
        )
    )
);

CREATE TABLE "ChangeRequest" (
    id SERIAL PRIMARY KEY,
    object_id INTEGER NOT NULL
        REFERENCES "PaleontologicalObject"(id),
    author_user_organization_id INTEGER NOT NULL
        REFERENCES "UserOrganization"(id),
    reviewed_by_user_organization_id INTEGER
        REFERENCES "UserOrganization"(id),
    field_name VARCHAR(100) NOT NULL,
    proposed_value TEXT NOT NULL,
    reason TEXT NOT NULL,
    status change_request_status
        NOT NULL DEFAULT 'CREATED',
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    reviewed_at TIMESTAMP
);

CREATE TABLE "AuditLog" (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES "User"(id),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id INTEGER,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION update_object_location()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'IN_TRANSIT'
       AND OLD.status = 'CREATED' THEN

        UPDATE "PaleontologicalObject"
        SET status = 'IN_TRANSFER'
        WHERE id = NEW.object_id;

    ELSIF NEW.status = 'RECEIVED'
       AND OLD.status = 'IN_TRANSIT' THEN

        UPDATE "PaleontologicalObject"
        SET current_user_organization_id =
                NEW.destination_user_organization_id,
            status = 'IN_STORAGE'
        WHERE id = NEW.object_id;

    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


CREATE TRIGGER trg_movement_location
AFTER UPDATE OF status ON "Movement"
FOR EACH ROW
EXECUTE FUNCTION update_object_location();
CREATE OR REPLACE FUNCTION update_restoration_status()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'IN_PROGRESS'
       AND OLD.status = 'WAITING' THEN

        UPDATE "PaleontologicalObject"
        SET status = 'ON_RESTORATION'
        WHERE id = NEW.object_id;

    ELSIF NEW.status = 'COMPLETED'
       AND OLD.status = 'IN_PROGRESS' THEN

        UPDATE "PaleontologicalObject"
        SET status = 'RETURNING'
        WHERE id = NEW.object_id;

    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


CREATE TRIGGER trg_restoration_status
AFTER UPDATE OF status ON "Restoration"
FOR EACH ROW
EXECUTE FUNCTION update_restoration_status();
CREATE OR REPLACE FUNCTION audit_operation()
RETURNS TRIGGER AS $$
DECLARE
    v_user_id INTEGER;
BEGIN
    v_user_id := NULLIF(
        current_setting('app.user_id', TRUE),
        ''
    )::INTEGER;

    INSERT INTO "AuditLog" (
        user_id,
        action,
        entity_type,
        entity_id
    )
    VALUES (
        v_user_id,
        TG_OP,
        TG_TABLE_NAME,
        NEW.id
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


CREATE TRIGGER trg_audit_object
AFTER INSERT OR UPDATE ON "PaleontologicalObject"
FOR EACH ROW
EXECUTE FUNCTION audit_operation();


CREATE TRIGGER trg_audit_movement
AFTER INSERT OR UPDATE ON "Movement"
FOR EACH ROW
EXECUTE FUNCTION audit_operation();


CREATE TRIGGER trg_audit_restoration
AFTER INSERT OR UPDATE ON "Restoration"
FOR EACH ROW
EXECUTE FUNCTION audit_operation();


CREATE TRIGGER trg_audit_change_request
AFTER INSERT OR UPDATE ON "ChangeRequest"
FOR EACH ROW
EXECUTE FUNCTION audit_operation();
-- Поиск объектов по названию
CREATE INDEX idx_object_name
ON "PaleontologicalObject"(name);

-- Фильтрация объектов по текущему хранителю и статусу
CREATE INDEX idx_object_current_status
ON "PaleontologicalObject"(
    current_user_organization_id,
    status
);

-- Получение объектов ответственного сотрудника
CREATE INDEX idx_object_responsible
ON "PaleontologicalObject"(
    responsible_user_organization_id
);

-- Поиск находок по обнаружившему сотруднику
CREATE INDEX idx_discovery_user
ON "ObjectDiscovery"(
    discovered_by_user_organization_id
);

-- Поиск находок в заданной области карты
CREATE INDEX idx_discovery_coordinates
ON "ObjectDiscovery"(latitude, longitude);

-- Получение материалов объекта
CREATE INDEX idx_media_object
ON "ObjectMedia"(object_id);

-- История перемещений объекта
CREATE INDEX idx_movement_object_date
ON "Movement"(object_id, sent_at DESC);

-- Активные перемещения
CREATE INDEX idx_movement_active
ON "Movement"(object_id)
WHERE status IN ('CREATED', 'IN_TRANSIT');

-- Поиск сотрудников организации
CREATE INDEX idx_userorg_organization
ON "UserOrganization"(organization_id);

-- Получение запросов на реставрацию объекта
CREATE INDEX idx_restoration_request_object
ON "RestorationRequest"(object_id);

-- Получение реставрационных работ объекта
CREATE INDEX idx_restoration_object
ON "Restoration"(object_id);

-- Назначенные работы реставратора
CREATE INDEX idx_restoration_restorer_status
ON "Restoration"(
    restorer_user_organization_id,
    status
);

-- Необработанные запросы на изменение
CREATE INDEX idx_change_request_pending
ON "ChangeRequest"(created_at)
WHERE status = 'CREATED';

-- История запросов на изменение объекта
CREATE INDEX idx_change_request_object
ON "ChangeRequest"(object_id);

-- Журнал действий пользователя
CREATE INDEX idx_audit_user_date
ON "AuditLog"(user_id, created_at DESC);

-- История операций с конкретной сущностью
CREATE INDEX idx_audit_entity
ON "AuditLog"(entity_type, entity_id);
