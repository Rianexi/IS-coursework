package ru.itmo.paleo.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import ru.itmo.paleo.entity.Account;
import ru.itmo.paleo.repository.AccountRepository;
import ru.itmo.paleo.repository.AuthTokenRepository;
import ru.itmo.paleo.security.JwtTokens;

class AuthenticationServiceTest {
    private final AccountRepository accounts = mock(AccountRepository.class);
    private final AuthTokenRepository tokens = mock(AuthTokenRepository.class);
    private final JwtTokens jwt = mock(JwtTokens.class);
    private final Clock clock = Clock.fixed(Instant.parse("2026-12-10T12:00:00Z"), ZoneOffset.UTC);
    private final AuthenticationService service = new AuthenticationService(accounts, tokens, jwt, clock, 900, 28800);
    private final String raw = "A".repeat(43);

    @Test void usedRefreshRevokesItsFamilyWithoutThrowingAndRollingBack() {
        UUID family = UUID.randomUUID();
        when(tokens.lockRefresh(anyString())).thenReturn(List.of(new AuthTokenRepository.RefreshState(family, 1, 0,
            clock.instant().plusSeconds(3600).atOffset(ZoneOffset.UTC), null, clock.instant().atOffset(ZoneOffset.UTC))));
        when(accounts.findById(1)).thenReturn(Optional.empty());
        assertTrue(service.refresh(raw).isEmpty());
        verify(tokens).revoke(family);
        verify(tokens, never()).insertRefresh(anyString(), any());
    }
    @Test void unknownOrMalformedRefreshDoesNotRevokeSomeoneElse() {
        when(tokens.lockRefresh(anyString())).thenReturn(List.of());
        assertTrue(service.refresh(null).isEmpty());
        assertTrue(service.refresh("bad").isEmpty());
        assertTrue(service.refresh(raw).isEmpty());
        verify(tokens, never()).revoke(any());
    }
    @Test void rotatesRefreshAndKeepsTheOriginalAbsoluteExpiry() {
        UUID family = UUID.randomUUID();
        var expiry = clock.instant().plusSeconds(1200);
        var account = mock(Account.class);
        when(account.isActive()).thenReturn(true);
        when(account.getAuthVersion()).thenReturn(2L);
        when(accounts.findById(1)).thenReturn(Optional.of(account));
        when(tokens.lockRefresh(anyString())).thenReturn(List.of(new AuthTokenRepository.RefreshState(family, 1, 2,
            expiry.atOffset(ZoneOffset.UTC), null, null)));
        var result = service.refresh(raw).orElseThrow();
        assertEquals(expiry, result.refreshExpiry());
        assertEquals(clock.instant().plusSeconds(900), result.accessExpiry());
        assertNotEquals(raw, result.refreshToken());
        verify(tokens).consume(anyString());
        verify(tokens).insertRefresh(argThat(hash -> hash.matches("[a-f0-9]{64}")), eq(family));
    }
}
