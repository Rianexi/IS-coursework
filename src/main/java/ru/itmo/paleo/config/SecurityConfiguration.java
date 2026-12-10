package ru.itmo.paleo.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import java.time.Clock;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.context.NullSecurityContextRepository;
import ru.itmo.paleo.security.JwtTokens;
import ru.itmo.paleo.security.JwtAuthenticationFilter;
import ru.itmo.paleo.security.TokenCookies;
import ru.itmo.paleo.service.AuthenticationService;
import ru.itmo.paleo.repository.AccountRepository;

@Configuration
@org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
class SecurityConfiguration {
    @Bean PasswordEncoder passwords() { return new BCryptPasswordEncoder(12); }
    @Bean Clock authClock() { return Clock.systemUTC(); }
    @Bean LoginAttemptLimiter loginAttempts(Clock clock) { return new LoginAttemptLimiter(clock); }

    @Bean UserDetailsService users(AccountRepository accounts) {
        return login -> accounts.findByLogin(login)
            .map(AccountPrincipal::new)
            .orElseThrow(() -> new UsernameNotFoundException(login));
    }

    @Bean SecurityFilterChain security(HttpSecurity http, LoginAttemptLimiter limiter,
        AuthenticationService authentication, JwtTokens jwt, TokenCookies cookies,
        @Value("${app.security.require-https:false}") boolean requireHttps) throws Exception {
        if (requireHttps) http.redirectToHttps(org.springframework.security.config.Customizer.withDefaults());
        var csrf = new CookieCsrfTokenRepository();
        csrf.setCookieCustomizer(cookie -> cookie.httpOnly(true).secure(cookies.secure()).sameSite("Strict").path("/"));
        return http
            .authorizeHttpRequests(r -> r.requestMatchers("/", "/index.html", "/assets/**", "/api/csrf", "/api/refresh").permitAll()
                .anyRequest().authenticated())
            .csrf(c -> c.csrfTokenRepository(csrf))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .securityContext(context -> context.securityContextRepository(new NullSecurityContextRepository()))
            .requestCache(cache -> cache.disable())
            .addFilterBefore(new LoginRateLimitFilter(limiter), UsernamePasswordAuthenticationFilter.class)
            .addFilterBefore(new JwtAuthenticationFilter(jwt, authentication, cookies), AuthorizationFilter.class)
            .headers(headers -> headers
                .referrerPolicy(policy -> policy.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                .contentSecurityPolicy(csp -> csp.policyDirectives("default-src 'self'; "
                    + "script-src 'self' https://api-maps.yandex.ru https://*.maps.yandex.net https://yastatic.net https://*.yastatic.net; "
                    + "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.yandex.ru https://*.yandex.net; "
                    + "connect-src 'self' https://*.yandex.ru https://*.yandex.net; font-src 'self' data:; "
                    + "worker-src 'self' blob:; frame-src https://*.yandex.ru; object-src 'none'; base-uri 'self'; "
                    + "form-action 'self'; frame-ancestors 'none'")))
            .formLogin(f -> f.loginProcessingUrl("/api/login")
                .successHandler((request,response,verified) -> {
                    var principal = (AccountPrincipal) verified.getPrincipal();
                    var tokens = authentication.login(principal.accountId(), principal.authVersion());
                    cookies.write(response, tokens.accessToken(), tokens.refreshToken(), tokens.accessExpiry(), tokens.refreshExpiry());
                    response.setStatus(204);
                })
                .failureHandler((q,s,e) -> securityError(s, 401)).permitAll())
            .logout(logout -> logout.disable())
            .exceptionHandling(e -> e.authenticationEntryPoint((q,s,x) -> securityError(s, 401))
                .accessDeniedHandler((q,s,x) -> securityError(s, 403)))
            .build();
    }

    private void securityError(jakarta.servlet.http.HttpServletResponse response, int status) throws java.io.IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write(status == 401 ? "{\"message\":\"Войдите в систему или проверьте логин и пароль\"}"
            : "{\"message\":\"Недостаточно прав или неверный CSRF-токен\"}");
    }

}
