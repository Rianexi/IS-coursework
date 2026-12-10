\set ON_ERROR_STOP on
\getenv new_password SECURITY_ADMIN_SECRET
SELECT format('ALTER ROLE paleo PASSWORD %L', :'new_password') \gexec
