package ru.itmo.paleo.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.web.filter.OncePerRequestFilter;

final class LoginRateLimitFilter extends OncePerRequestFilter {
    private final LoginAttemptLimiter limiter;
    LoginRateLimitFilter(LoginAttemptLimiter limiter) { this.limiter = limiter; }

    @Override protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equals(request.getMethod()) || !"/api/login".equals(request.getServletPath());
    }

    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                             FilterChain chain) throws IOException, ServletException {
        String login = request.getParameter("username");
        if (login == null) login = "";
        if (login.length() > 100) login = login.substring(0, 100);
        int retry = limiter.retryAfter(request.getRemoteAddr(), login);
        if (retry > 0) {
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(retry));
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"message\":\"Слишком много попыток входа. Повторите позже\"}");
            return;
        }
        chain.doFilter(request, response);
    }
}
