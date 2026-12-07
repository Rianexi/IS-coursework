package ru.itmo.paleo.config;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

class StartupGuardsTest {
    @Test void refusesPrivilegedRuntimeCredentials() {
        var jdbc = mock(JdbcTemplate.class);
        when(jdbc.queryForObject(anyString(), eq(Boolean.class))).thenReturn(true);
        assertThrows(IllegalStateException.class, () -> new RuntimeDatabaseGuard(jdbc).afterPropertiesSet());
    }
    @Test void allowsLimitedRuntimeCredentials() {
        var jdbc = mock(JdbcTemplate.class);
        when(jdbc.queryForObject(anyString(), eq(Boolean.class))).thenReturn(false);
        assertDoesNotThrow(() -> new RuntimeDatabaseGuard(jdbc).afterPropertiesSet());
    }
    @Test void refusesActiveDemoPasswordsBeforeServingRequests() {
        var jdbc = mock(JdbcTemplate.class);
        var passwords = mock(PasswordEncoder.class);
        when(jdbc.queryForList(anyString(), eq(String.class))).thenReturn(List.of("demo-hash"));
        when(passwords.matches("PaleoDemo2026", "demo-hash")).thenReturn(true);
        assertThrows(IllegalStateException.class, () -> new ProductionConfigurationGuard(jdbc, passwords).afterPropertiesSet());
    }
}
