package ru.itmo.paleo.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.itmo.paleo.repository.AccountRepository;
import ru.itmo.paleo.repository.AuthTokenRepository;
import ru.itmo.paleo.security.JwtTokens;
import static ru.itmo.paleo.domain.BusinessException.problem;

@Service
@Transactional
public class AuthenticationService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private final AccountRepository accounts;
    private final AuthTokenRepository repository;
    private final JwtTokens jwt;
    private final Clock clock;
    private final Duration accessTtl;
    private final Duration refreshTtl;

    public AuthenticationService(AccountRepository accounts, AuthTokenRepository repository, JwtTokens jwt, Clock clock,
                                 @Value("${app.security.jwt.access-ttl:900}") long accessSeconds,
                                 @Value("${app.security.jwt.refresh-ttl:28800}") long refreshSeconds) {
        if (accessSeconds < 1 || accessSeconds > 3600 || refreshSeconds < accessSeconds || refreshSeconds > 2678400)
            throw new IllegalArgumentException("Invalid JWT lifetime settings");
        this.accounts = accounts;
        this.repository = repository;
        this.jwt = jwt;
        this.clock = clock;
        accessTtl = Duration.ofSeconds(accessSeconds);
        refreshTtl = Duration.ofSeconds(refreshSeconds);
    }

    public Tokens login(int accountId, long verifiedVersion) {
        var account = accounts.findById(accountId).orElseThrow(() -> problem(401, "Учётная запись недоступна"));
        if (!account.isActive() || account.getAuthVersion() != verifiedVersion)
            throw problem(401, "Учётные данные изменились. Войдите заново");
        repository.removeExpired();
        UUID family = UUID.randomUUID();
        Instant expiry = clock.instant().plus(refreshTtl);
        repository.createFamily(family, accountId, verifiedVersion, expiry);
        return issue(accountId, verifiedVersion, family, expiry);
    }

    public Optional<Tokens> refresh(String raw) {
        if (raw == null || !raw.matches("[A-Za-z0-9_-]{43}")) return Optional.empty();
        String hash = hash(raw);
        var found = repository.lockRefresh(hash);
        if (found.isEmpty()) return Optional.empty();
        var state = found.getFirst();
        var account = accounts.findById(state.userId());
        if (state.consumedAt() != null || state.revokedAt() != null || !state.expiresAt().toInstant().isAfter(clock.instant())
            || account.isEmpty() || !account.get().isActive() || account.get().getAuthVersion() != state.authVersion()) {
            repository.revoke(state.familyId());
            // Return normally so replay revocation is committed before the controller sends 401.
            return Optional.empty();
        }
        repository.consume(hash);
        return Optional.of(issue(state.userId(), state.authVersion(), state.familyId(), state.expiresAt().toInstant()));
    }

    @Transactional(readOnly = true)
    public boolean active(JwtTokens.AccessToken token) {
        return repository.active(token.principal().familyId(), token.principal().accountId(), token.version());
    }

    public void logout(UUID family) { repository.revoke(family); }

    private Tokens issue(int user, long version, UUID family, Instant familyExpiry) {
        Instant accessExpiry = clock.instant().plus(accessTtl);
        if (accessExpiry.isAfter(familyExpiry)) accessExpiry = familyExpiry;
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String refresh = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        repository.insertRefresh(hash(refresh), family);
        return new Tokens(jwt.issue(user, version, family, accessExpiry), refresh, accessExpiry, familyExpiry);
    }

    private String hash(String raw) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.US_ASCII))); }
        catch (NoSuchAlgorithmException error) { throw new IllegalStateException(error); }
    }

    public record Tokens(String accessToken, String refreshToken, Instant accessExpiry, Instant refreshExpiry) {}
}
