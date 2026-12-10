\set ON_ERROR_STOP on
\getenv runtime_password DB_RUNTIME_PASSWORD
\getenv migration_password DB_MIGRATION_PASSWORD

SELECT length(:'runtime_password') >= 32 AND length(:'migration_password') >= 32
       AND :'runtime_password' <> :'migration_password' AS valid_passwords \gset
\if :valid_passwords
\else
  \echo 'Distinct database passwords of at least 32 characters are required.'
  DO $$ BEGIN RAISE EXCEPTION 'Invalid database role passwords'; END $$;
\endif

SELECT 'CREATE ROLE paleo_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS'
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='paleo_app') \gexec
SELECT 'CREATE ROLE paleo_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS'
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='paleo_migrator') \gexec
SELECT format('ALTER ROLE paleo_app PASSWORD %L', :'runtime_password') \gexec
SELECT format('ALTER ROLE paleo_migrator PASSWORD %L', :'migration_password') \gexec
ALTER ROLE paleo_app NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
ALTER ROLE paleo_migrator NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
ALTER ROLE paleo_app SET search_path = public, pg_temp;
ALTER ROLE paleo_migrator SET search_path = public, pg_temp;

-- Works both on a fresh database and the existing coursework volume.
SELECT format('ALTER %s %I.%I OWNER TO paleo_migrator',
       CASE c.relkind WHEN 'S' THEN 'SEQUENCE' WHEN 'v' THEN 'VIEW' WHEN 'm' THEN 'MATERIALIZED VIEW' ELSE 'TABLE' END,
       n.nspname, c.relname)
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relkind IN ('r','p','S','v','m')
ORDER BY c.relkind='S' \gexec
SELECT format('ALTER FUNCTION %s OWNER TO paleo_migrator', p.oid::regprocedure)
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' \gexec
SELECT format('ALTER TYPE %I.%I OWNER TO paleo_migrator', n.nspname, t.typname)
FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace
WHERE n.nspname='public' AND t.typtype='e' \gexec
ALTER SCHEMA public OWNER TO paleo_migrator;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM paleo_app;
GRANT USAGE ON SCHEMA public TO paleo_app;
GRANT USAGE, CREATE ON SCHEMA public TO paleo_migrator;
REVOKE CREATE, TEMPORARY ON DATABASE :DBNAME FROM PUBLIC;
GRANT CONNECT ON DATABASE :DBNAME TO paleo_app, paleo_migrator;
ALTER DEFAULT PRIVILEGES FOR ROLE paleo_migrator IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO paleo_app;
