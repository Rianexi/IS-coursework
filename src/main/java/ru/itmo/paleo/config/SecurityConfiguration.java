package ru.itmo.paleo.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import java.time.Clock;
import java.time.Duration;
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
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import ru.itmo.paleo.repository.AccountRepository;

@Configuration
@org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
class SecurityConfiguration {
    @Bean PasswordEncoder passwords() { return new BCryptPasswordEncoder(12); }
    @Bean LoginAttemptLimiter loginAttempts() { return new LoginAttemptLimiter(Clock.systemUTC()); }

    @Bean UserDetailsService users(AccountRepository accounts) {
        return login -> accounts.findByLogin(login)
            .map(AccountPrincipal::new)
            .orElseThrow(() -> new UsernameNotFoundException(login));
    }

    @Bean SecurityFilterChain security(HttpSecurity http, AccountRepository accounts, LoginAttemptLimiter limiter,
        @Value("${app.security.require-https:false}") boolean requireHttps,
        @Value("${app.security.session-max-age-seconds:28800}") long maxAge) throws Exception {
        if (requireHttps) http.redirectToHttps(org.springframework.security.config.Customizer.withDefaults());
        return http
            .authorizeHttpRequests(r -> r.requestMatchers("/", "/index.html", "/assets/**", "/api/csrf").permitAll()
                .anyRequest().authenticated())
            .csrf(c -> c.csrfTokenRepository(new HttpSessionCsrfTokenRepository()))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
                .sessionFixation(fixation -> fixation.changeSessionId()))
            .requestCache(cache -> cache.disable())
            .addFilterBefore(new LoginRateLimitFilter(limiter), UsernamePasswordAuthenticationFilter.class)
            .addFilterBefore(new SessionVersionFilter(accounts, Duration.ofSeconds(maxAge)), AuthorizationFilter.class)
            .headers(headers -> headers
                .referrerPolicy(policy -> policy.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                .contentSecurityPolicy(csp -> csp.policyDirectives("default-src 'self'; "
                    + "script-src 'self' https://api-maps.yandex.ru https://*.maps.yandex.net https://yastatic.net https://*.yastatic.net; "
                    + "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.yandex.ru https://*.yandex.net; "
                    + "connect-src 'self' https://*.yandex.ru https://*.yandex.net; font-src 'self' data:; "
                    + "worker-src 'self' blob:; frame-src https://*.yandex.ru; object-src 'none'; base-uri 'self'; "
                    + "form-action 'self'; frame-ancestors 'none'")))
            .formLogin(f -> f.loginProcessingUrl("/api/login")
                .successHandler((q,s,a) -> s.setStatus(204))
                .failureHandler((q,s,e) -> s.sendError(401)).permitAll())
            .logout(l -> l.logoutUrl("/api/logout").logoutSuccessHandler((q,s,a) -> s.setStatus(204)))
            .exceptionHandling(e -> e.authenticationEntryPoint((q,s,x) -> s.sendError(401)))
            .build();
    }
}
