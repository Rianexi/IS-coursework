package ru.itmo.paleo.config;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.time.Clock;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.junit.jupiter.web.SpringJUnitWebConfig;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import ru.itmo.paleo.controller.AuthController;
import ru.itmo.paleo.entity.Account;
import ru.itmo.paleo.repository.AccountRepository;
import ru.itmo.paleo.repository.AuthTokenRepository;
import ru.itmo.paleo.security.JwtTokens;
import ru.itmo.paleo.security.TokenCookies;
import ru.itmo.paleo.service.AccessService;
import ru.itmo.paleo.service.AuthenticationService;

@SpringJUnitWebConfig(classes={SecurityConfiguration.class, SecurityConfigurationTest.TestConfiguration.class})
class SecurityConfigurationTest {
    static final String SECRET = java.util.Base64.getEncoder().encodeToString(new byte[32]);
    @Configuration @EnableWebMvc static class TestConfiguration {
        @Bean AccountRepository accounts() { return mock(AccountRepository.class); }
        @Bean AuthTokenRepository tokenRepository() { return mock(AuthTokenRepository.class); }
        @Bean AccessService access() { return mock(AccessService.class); }
        @Bean JwtTokens jwt(Clock clock) { return new JwtTokens(SECRET, "paleoregistry", clock); }
        @Bean TokenCookies cookies(Clock clock) { return new TokenCookies(false, clock); }
        @Bean AuthenticationService authentication(AccountRepository accounts, AuthTokenRepository tokens, JwtTokens jwt, Clock clock) {
            return new AuthenticationService(accounts, tokens, jwt, clock, 900, 28800);
        }
        @Bean AuthController authController(AccessService access, AuthenticationService auth, TokenCookies cookies) {
            return new AuthController(access, auth, cookies, "");
        }
        @Bean PrivateEndpoint endpoint() { return new PrivateEndpoint(); }
    }
    @RestController static class PrivateEndpoint {
        @GetMapping("/api/private") String value() { return "protected"; }
    }
    @Autowired WebApplicationContext context;
    @Autowired AccountRepository accounts;
    @Autowired AuthTokenRepository tokens;
    @Autowired PasswordEncoder passwords;
    MockMvc mvc;
    Account account;
    final Set<UUID> active = new HashSet<>();

    @BeforeEach void setup() {
        reset(accounts, tokens);
        active.clear();
        account = mock(Account.class);
        when(account.getId()).thenReturn(1);
        when(account.isActive()).thenReturn(true);
        when(account.getPasswordHash()).thenReturn(passwords.encode("SecurePassword2026"));
        when(accounts.findByLogin("admin")).thenReturn(Optional.of(account));
        when(accounts.findById(1)).thenReturn(Optional.of(account));
        doAnswer(call -> { active.add(call.getArgument(0)); return null; }).when(tokens)
            .createFamily(any(UUID.class), eq(1), anyLong(), any());
        doAnswer(call -> { active.remove(call.getArgument(0)); return null; }).when(tokens).revoke(any());
        when(tokens.active(any(), eq(1), anyLong())).thenAnswer(call ->
            active.contains(call.getArgument(0)) && account.isActive() && account.getAuthVersion() == (long)call.getArgument(2));
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    MvcResult csrf() throws Exception {
        return mvc.perform(get("/api/csrf").servletPath("/api/csrf")).andExpect(status().isOk()).andReturn();
    }
    Cookie login() throws Exception {
        var csrf = csrf();
        var result = mvc.perform(post("/api/login").servletPath("/api/login")
            .cookie(csrf.getResponse().getCookie("XSRF-TOKEN"))
            .header("X-XSRF-TOKEN", (String)JsonPath.read(csrf.getResponse().getContentAsString(), "$.token"))
            .param("username","admin").param("password","SecurePassword2026"))
            .andExpect(status().isNoContent()).andReturn();
        assertNull(result.getRequest().getSession(false), "JWT login must not create HttpSession");
        Cookie access = result.getResponse().getCookie(TokenCookies.ACCESS);
        assertNotNull(access);
        assertTrue(access.isHttpOnly());
        assertEquals(3, access.getValue().split("\\.").length);
        assertTrue(result.getResponse().getHeaders("Set-Cookie").stream().anyMatch(h -> h.contains("SameSite=Strict")));
        return access;
    }
    @Test void requiresJwtAndCsrfWithoutCreatingASession() throws Exception {
        var csrf = csrf();
        assertNull(csrf.getRequest().getSession(false));
        mvc.perform(get("/api/private").servletPath("/api/private")).andExpect(status().isUnauthorized());
        var access = login();
        mvc.perform(post("/api/logout").cookie(access)).andExpect(status().isForbidden());
        var result = mvc.perform(get("/api/private").servletPath("/api/private").cookie(access))
            .andExpect(status().isOk()).andReturn();
        assertNull(result.getRequest().getSession(false));
    }
    @Test void changedCredentialsRevokeExistingJwt() throws Exception {
        var access = login();
        when(account.getAuthVersion()).thenReturn(1L);
        mvc.perform(get("/api/private").servletPath("/api/private").cookie(access)).andExpect(status().isUnauthorized());
    }
    @Test void inactiveAccountRevokesExistingJwt() throws Exception {
        var access = login();
        when(account.isActive()).thenReturn(false);
        mvc.perform(get("/api/private").servletPath("/api/private").cookie(access)).andExpect(status().isUnauthorized());
    }
    @Test void logoutRevokesACapturedAccessToken() throws Exception {
        var access = login();
        var csrf = csrf();
        mvc.perform(post("/api/logout").servletPath("/api/logout").cookie(access,csrf.getResponse().getCookie("XSRF-TOKEN"))
            .header("X-XSRF-TOKEN",(String)JsonPath.read(csrf.getResponse().getContentAsString(),"$.token")))
            .andExpect(status().isNoContent());
        mvc.perform(get("/api/private").servletPath("/api/private").cookie(access)).andExpect(status().isUnauthorized());
    }
    @Test void loginThrottlingReturnsRetryAfter() throws Exception {
        var csrf = csrf();
        for (int i=0;i<9;i++) mvc.perform(post("/api/login").servletPath("/api/login")
            .cookie(csrf.getResponse().getCookie("XSRF-TOKEN"))
            .header("X-XSRF-TOKEN",(String)JsonPath.read(csrf.getResponse().getContentAsString(),"$.token"))
            .header("X-Forwarded-For","different-client").param("username","unknown").param("password","wrong"))
            .andExpect(i<8 ? status().isUnauthorized() : status().isTooManyRequests());
    }
}
