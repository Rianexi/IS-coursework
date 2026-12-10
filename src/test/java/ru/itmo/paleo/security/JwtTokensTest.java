package ru.itmo.paleo.security;

import static org.junit.jupiter.api.Assertions.*;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.JwtException;

class JwtTokensTest {
    private static final String KEY = Base64.getEncoder().encodeToString(new byte[32]);
    static class TestClock extends Clock {
        Instant now = Instant.parse("2026-12-10T12:00:00Z");
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }
    @Test void validatesSignedClaimsAndRejectsExpiry() {
        var clock = new TestClock();
        var jwt = new JwtTokens(KEY, "paleoregistry", clock);
        var family = UUID.randomUUID();
        String raw = jwt.issue(7, 3, family, clock.instant().plusSeconds(900));
        var token = jwt.verify(raw);
        assertEquals("7", token.principal().getName());
        assertEquals(family, token.principal().familyId());
        assertEquals(3, token.version());
        clock.now = clock.now.plusSeconds(931);
        assertThrows(JwtException.class, () -> jwt.verify(raw));
    }
    @Test void rejectsTamperedPayloadAndWrongSignatureOrIssuer() {
        var clock = new TestClock();
        var jwt = new JwtTokens(KEY, "paleoregistry", clock);
        String raw = jwt.issue(7, 0, UUID.randomUUID(), clock.instant().plusSeconds(900));
        var parts = raw.split("\\.");
        String payload = new String(Base64.getUrlDecoder().decode(parts[1]), java.nio.charset.StandardCharsets.UTF_8);
        parts[1] = Base64.getUrlEncoder().withoutPadding().encodeToString(payload.replace("\"sub\":\"7\"", "\"sub\":\"1\"")
            .getBytes(java.nio.charset.StandardCharsets.UTF_8));
        assertThrows(JwtException.class, () -> jwt.verify(String.join(".", parts)));
        byte[] otherBytes = new byte[32];
        java.util.Arrays.fill(otherBytes, (byte)1);
        var otherKey = new JwtTokens(Base64.getEncoder().encodeToString(otherBytes), "paleoregistry", clock);
        assertThrows(JwtException.class, () -> otherKey.verify(raw));
        assertThrows(JwtException.class, () -> new JwtTokens(KEY, "other-issuer", clock).verify(raw));
        assertThrows(JwtException.class, () -> jwt.verify("not-a-jwt"));
    }
    @Test void refusesMissingOrWeakSecret() {
        assertThrows(IllegalStateException.class, () -> new JwtTokens("", "paleoregistry", Clock.systemUTC()));
        assertThrows(IllegalStateException.class, () -> new JwtTokens("!bad", "paleoregistry", Clock.systemUTC()));
    }
}
