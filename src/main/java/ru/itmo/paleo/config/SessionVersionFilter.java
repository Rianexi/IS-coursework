package ru.itmo.paleo.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import ru.itmo.paleo.repository.AccountRepository;

final class SessionVersionFilter extends OncePerRequestFilter {
    private final AccountRepository accounts;
    private final long maxAge;

    SessionVersionFilter(AccountRepository accounts, Duration maxAge) {
        this.accounts = accounts;
        this.maxAge = maxAge.toMillis();
    }

    @Override protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getServletPath().startsWith("/api/");
    }

    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                             FilterChain chain) throws ServletException, IOException {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof AccountPrincipal principal) {
            var account = accounts.findById(principal.accountId());
            var session = request.getSession(false);
            boolean expired = session == null || System.currentTimeMillis() - session.getCreationTime() >= maxAge;
            if (expired || account.isEmpty() || !account.get().isActive()
                || account.get().getAuthVersion() != principal.authVersion()) {
                if (session != null) session.invalidate();
                SecurityContextHolder.clearContext();
                response.setStatus(401);
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"message\":\"Сессия завершена. Войдите заново\"}");
                return;
            }
        }
        chain.doFilter(request, response);
    }
}
