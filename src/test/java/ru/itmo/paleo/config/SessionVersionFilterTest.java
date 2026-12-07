package ru.itmo.paleo.config;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.time.Duration;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import ru.itmo.paleo.entity.Account;
import ru.itmo.paleo.repository.AccountRepository;

class SessionVersionFilterTest {
    @Test void expiresEvenAnOtherwiseValidSessionAfterTheAbsoluteDeadline() throws Exception {
        var account = mock(Account.class);
        when(account.getId()).thenReturn(1);
        when(account.getPasswordHash()).thenReturn("hash");
        when(account.isActive()).thenReturn(true);
        var accounts = mock(AccountRepository.class);
        when(accounts.findById(1)).thenReturn(Optional.of(account));
        var principal = new AccountPrincipal(account);
        SecurityContextHolder.getContext().setAuthentication(
            UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities()));
        try {
            var request = new MockHttpServletRequest("GET", "/api/me");
            request.setServletPath("/api/me");
            var session = request.getSession();
            var response = new MockHttpServletResponse();
            new SessionVersionFilter(accounts, Duration.ZERO).doFilter(request, response,
                (q,s) -> fail("Expired session reached the endpoint"));
            assertEquals(401, response.getStatus());
            assertNull(SecurityContextHolder.getContext().getAuthentication());
            assertTrue(((org.springframework.mock.web.MockHttpSession)session).isInvalid());
        } finally { SecurityContextHolder.clearContext(); }
    }
}
