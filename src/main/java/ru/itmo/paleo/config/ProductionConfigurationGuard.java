package ru.itmo.paleo.config;

import org.springframework.beans.factory.InitializingBean;
import org.springframework.boot.sql.init.dependency.DependsOnDatabaseInitialization;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Profile("prod")
@DependsOnDatabaseInitialization
class ProductionConfigurationGuard implements InitializingBean {
    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwords;
    ProductionConfigurationGuard(JdbcTemplate jdbc, PasswordEncoder passwords) {
        this.jdbc = jdbc; this.passwords = passwords;
    }
    @Override public void afterPropertiesSet() {
        for (String hash : jdbc.queryForList("select password_hash from \"User\" where active", String.class)) {
            if (passwords.matches("PaleoDemo2026", hash)) {
                throw new IllegalStateException("Production cannot start with active demonstration passwords. Change account passwords before enabling the prod profile.");
            }
        }
    }
}
