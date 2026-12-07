package ru.itmo.paleo.config;

import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.junit.jupiter.web.SpringJUnitWebConfig;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import org.springframework.beans.factory.annotation.Autowired;
import ru.itmo.paleo.entity.Account;
import ru.itmo.paleo.repository.AccountRepository;

@SpringJUnitWebConfig(classes={SecurityConfiguration.class, SecurityConfigurationTest.TestConfiguration.class})
class SecurityConfigurationTest {
    @Configuration @EnableWebMvc static class TestConfiguration {
        @Bean AccountRepository accounts() { return mock(AccountRepository.class); }
        @Bean PrivateEndpoint endpoint() { return new PrivateEndpoint(); }
    }
    @RestController static class PrivateEndpoint {
        @GetMapping("/api/private") String value() { return "protected"; }
    }
    @Autowired WebApplicationContext context;
    @Autowired AccountRepository accounts;
    @Autowired PasswordEncoder passwords;
    MockMvc mvc;
    Account account;

    @BeforeEach void setup() {
        reset(accounts);
        account = mock(Account.class);
        when(account.getId()).thenReturn(1);
        when(account.isActive()).thenReturn(true);
        when(account.getPasswordHash()).thenReturn(passwords.encode("SecurePassword2026"));
        when(accounts.findByLogin("admin")).thenReturn(Optional.of(account));
        when(accounts.findById(1)).thenReturn(Optional.of(account));
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }
    MockHttpSession login() throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/login").servletPath("/api/login").with(csrf())
            .param("username","admin").param("password","SecurePassword2026"))
            .andExpect(status().isNoContent()).andReturn().getRequest().getSession(false);
    }
    @Test void requiresAuthenticationAndCsrf() throws Exception {
        mvc.perform(get("/api/private").servletPath("/api/private")).andExpect(status().isUnauthorized());
        var session = login();
        mvc.perform(post("/api/logout").session(session)).andExpect(status().isForbidden());
        mvc.perform(get("/api/private").servletPath("/api/private").session(session)).andExpect(status().isOk());
    }
    @Test void changedCredentialsRevokeAnExistingSession() throws Exception {
        var session = login();
        when(account.getAuthVersion()).thenReturn(1L);
        mvc.perform(get("/api/private").servletPath("/api/private").session(session)).andExpect(status().isUnauthorized());
        org.junit.jupiter.api.Assertions.assertTrue(session.isInvalid());
    }
    @Test void inactiveAccountRevokesAnExistingSession() throws Exception {
        var session = login();
        when(account.isActive()).thenReturn(false);
        mvc.perform(get("/api/private").servletPath("/api/private").session(session)).andExpect(status().isUnauthorized());
    }
    @Test void loginThrottlingReturnsRetryAfter() throws Exception {
        for (int i=0;i<8;i++) mvc.perform(post("/api/login").servletPath("/api/login").with(csrf())
            .param("username","unknown").param("password","wrong"))
            .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/login").servletPath("/api/login").with(csrf())
            .header("X-Forwarded-For","different-client").param("username","unknown").param("password","wrong"))
            .andExpect(status().isTooManyRequests()).andExpect(header().exists("Retry-After"));
    }
}
