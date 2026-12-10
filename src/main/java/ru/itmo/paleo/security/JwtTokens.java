package ru.itmo.paleo.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;

@Component
public final class JwtTokens {
    private final JwtEncoder encoder;
    private final JwtDecoder decoder;
    private final String issuer;
    private final Clock clock;

    public JwtTokens(@Value("${app.security.jwt.secret}") String secret,
                     @Value("${app.security.jwt.issuer:paleoregistry}") String issuer, Clock clock) {
        byte[] bytes;
        try { bytes = Base64.getDecoder().decode(secret); }
        catch (IllegalArgumentException error) { throw new IllegalStateException("JWT_SECRET must be Base64 encoded", error); }
        if (bytes.length < 32) throw new IllegalStateException("JWT_SECRET must contain at least 32 random bytes");
        var key = new SecretKeySpec(bytes, "HmacSHA256");
        encoder = NimbusJwtEncoder.withSecretKey(key).algorithm(MacAlgorithm.HS256).build();
        var verifier = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        var timestamps = new JwtTimestampValidator(Duration.ofSeconds(30));
        timestamps.setClock(clock);
        verifier.setJwtValidator(new DelegatingOAuth2TokenValidator<>(timestamps, new JwtIssuerValidator(issuer),
            new JwtClaimValidator<List<String>>("aud", audience -> audience != null && audience.contains("paleo-web")),
            new JwtClaimValidator<String>("token_use", "access"::equals)));
        decoder = verifier;
        this.issuer = issuer;
        this.clock = clock;
    }

    public String issue(int accountId, long version, UUID familyId, Instant expiresAt) {
        var claims = JwtClaimsSet.builder().issuer(issuer).audience(List.of("paleo-web"))
            .subject(Integer.toString(accountId)).id(UUID.randomUUID().toString())
            .issuedAt(clock.instant()).notBefore(clock.instant()).expiresAt(expiresAt)
            .claim("ver", version).claim("sid", familyId.toString()).claim("token_use", "access").build();
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).type("JWT").build(), claims)).getTokenValue();
    }

    public AccessToken verify(String value) {
        if (value == null || value.length() > 4096) throw new BadJwtException("Invalid access token");
        var jwt = decoder.decode(value);
        try {
            int accountId = Integer.parseInt(jwt.getSubject());
            Number version = jwt.getClaim("ver");
            if (accountId <= 0 || version == null || version.longValue() < 0 || jwt.getIssuedAt() == null
                || jwt.getExpiresAt() == null || !jwt.getExpiresAt().isAfter(jwt.getIssuedAt())
                || jwt.getIssuedAt().isAfter(clock.instant().plusSeconds(30))) throw new IllegalArgumentException();
            UUID.fromString(jwt.getId());
            return new AccessToken(new JwtPrincipal(accountId, UUID.fromString(jwt.getClaimAsString("sid"))), version.longValue());
        } catch (IllegalArgumentException | NullPointerException | ClassCastException error) {
            throw new BadJwtException("Invalid access token claims", error);
        }
    }

    public record AccessToken(JwtPrincipal principal, long version) {}
}
