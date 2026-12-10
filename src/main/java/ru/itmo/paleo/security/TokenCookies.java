package ru.itmo.paleo.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

@Component
public final class TokenCookies {
    public static final String ACCESS = "paleo_access";
    public static final String REFRESH = "paleo_refresh";
    private final boolean secure;
    private final Clock clock;

    public TokenCookies(@Value("${app.security.cookie-secure:true}") boolean secure, Clock clock) {
        this.secure = secure;
        this.clock = clock;
    }

    public boolean secure() { return secure; }

    public String read(HttpServletRequest request, String name) {
        if (request.getCookies() == null) return null;
        for (var cookie : request.getCookies()) if (name.equals(cookie.getName())) return cookie.getValue();
        return null;
    }

    public void write(HttpServletResponse response, String access, String refresh, Instant accessExpiry, Instant refreshExpiry) {
        set(response, ACCESS, access, Duration.between(clock.instant(), accessExpiry));
        set(response, REFRESH, refresh, Duration.between(clock.instant(), refreshExpiry));
        response.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from("JSESSIONID", "").path("/").httpOnly(true)
            .secure(secure).sameSite("Strict").maxAge(Duration.ZERO).build().toString());
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
    }

    public void clear(HttpServletResponse response) {
        set(response, ACCESS, "", Duration.ZERO);
        set(response, REFRESH, "", Duration.ZERO);
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
    }

    private void set(HttpServletResponse response, String name, String value, Duration age) {
        response.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from(name, value).httpOnly(true).secure(secure)
            .sameSite("Strict").path("/api").maxAge(age.isNegative() ? Duration.ZERO : age).build().toString());
    }
}
