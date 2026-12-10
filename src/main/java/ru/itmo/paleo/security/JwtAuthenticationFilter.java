package ru.itmo.paleo.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.web.filter.OncePerRequestFilter;
import ru.itmo.paleo.service.AuthenticationService;

public final class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtTokens jwt;
    private final AuthenticationService authentication;
    private final TokenCookies cookies;

    public JwtAuthenticationFilter(JwtTokens jwt, AuthenticationService authentication, TokenCookies cookies) {
        this.jwt = jwt;
        this.authentication = authentication;
        this.cookies = cookies;
    }

    @Override protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        return !path.startsWith("/api/") || List.of("/api/login", "/api/refresh", "/api/csrf").contains(path);
    }

    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
        throws IOException, ServletException {
        String raw = cookies.read(request, TokenCookies.ACCESS);
        if (raw != null) {
            try {
                var token = jwt.verify(raw);
                if (!authentication.active(token)) { unauthorized(response); return; }
                var context = SecurityContextHolder.createEmptyContext();
                context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(token.principal(), null,
                    List.of(new SimpleGrantedAuthority("AUTHENTICATED"))));
                SecurityContextHolder.setContext(context);
            } catch (JwtException error) { unauthorized(response); return; }
        }
        chain.doFilter(request, response);
    }

    private void unauthorized(HttpServletResponse response) throws IOException {
        SecurityContextHolder.clearContext();
        response.setStatus(401);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"message\":\"Доступ истёк или отозван. Войдите заново\"}");
    }
}
