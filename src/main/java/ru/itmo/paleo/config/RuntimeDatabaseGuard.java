package ru.itmo.paleo.config;

import org.springframework.beans.factory.InitializingBean;
import org.springframework.boot.sql.init.dependency.DependsOnDatabaseInitialization;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
@DependsOnDatabaseInitialization
class RuntimeDatabaseGuard implements InitializingBean {
    private final JdbcTemplate jdbc;
    RuntimeDatabaseGuard(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @Override public void afterPropertiesSet() {
        Boolean unsafe = jdbc.queryForObject("""
            select rolsuper or rolcreatedb or rolcreaterole or rolreplication or rolbypassrls
                or has_schema_privilege(current_user, 'public', 'CREATE')
            from pg_roles where rolname=current_user
            """, Boolean.class);
        if (!Boolean.FALSE.equals(unsafe)) {
            throw new IllegalStateException("Runtime database account must have limited privileges. Run deploy/postgres/roles.sql and configure separate migration credentials.");
        }
    }
}
