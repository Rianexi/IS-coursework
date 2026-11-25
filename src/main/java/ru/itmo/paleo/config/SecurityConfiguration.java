package ru.itmo.paleo.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import ru.itmo.paleo.repository.AccountRepository;

@Configuration
class SecurityConfiguration {
    @Bean PasswordEncoder passwords() { return new BCryptPasswordEncoder(); }

    @Bean UserDetailsService users(AccountRepository accounts) {
        return login -> accounts.findByLogin(login)
            .map(a -> User.withUsername(a.getId().toString()).password(a.getPasswordHash())
                .authorities("AUTHENTICATED").disabled(!a.isActive()).build())
            .orElseThrow(() -> new UsernameNotFoundException(login));
    }

    @Bean SecurityFilterChain security(HttpSecurity http) throws Exception {
        return http
            .authorizeHttpRequests(r -> r.requestMatchers("/", "/index.html", "/assets/**", "/api/csrf").permitAll()
                .anyRequest().authenticated())
            .csrf(c -> c.csrfTokenRepository(new HttpSessionCsrfTokenRepository()))
            .formLogin(f -> f.loginProcessingUrl("/api/login")
                .successHandler((q,s,a) -> s.setStatus(204))
                .failureHandler((q,s,e) -> s.sendError(401)).permitAll())
            .logout(l -> l.logoutUrl("/api/logout").logoutSuccessHandler((q,s,a) -> s.setStatus(204)))
            .exceptionHandling(e -> e.authenticationEntryPoint((q,s,x) -> s.sendError(401)))
            .build();
    }
}
