\set ON_ERROR_STOP on
BEGIN;
SET LOCAL ROLE paleo_app;
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=current_user AND
        (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) THEN
        RAISE EXCEPTION 'Runtime privileges are excessive';
    END IF;
    BEGIN
        CREATE TABLE public.security_forbidden(id INT);
        RAISE EXCEPTION 'Runtime account can create tables';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
        UPDATE "AuditLog" SET action='forbidden';
        RAISE EXCEPTION 'Runtime account can rewrite audit entries';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
        DELETE FROM "AuditLog";
        RAISE EXCEPTION 'Runtime account can delete audit entries';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
        PERFORM * FROM flyway_schema_history;
        RAISE EXCEPTION 'Runtime account can access migration history';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END;
$$;
ROLLBACK;
\echo 'PASS: limited runtime role, no DDL, no audit rewriting, no migration history access'
