package ru.itmo.paleo.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.security.Principal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.itmo.paleo.dto.response.CsrfResponse;
import ru.itmo.paleo.dto.response.CurrentUserResponse;
import ru.itmo.paleo.security.JwtPrincipal;
import ru.itmo.paleo.security.TokenCookies;
import ru.itmo.paleo.service.AccessService;
import ru.itmo.paleo.service.AuthenticationService;

@RestController
@RequestMapping("/api")
public class AuthController {
    private final AccessService access;
    private final AuthenticationService authentication;
    private final TokenCookies cookies;
    private final String mapsKey;

    public AuthController(AccessService access, AuthenticationService authentication, TokenCookies cookies,
                          @Value("${app.maps-key:}") String mapsKey) {
        this.access = access;
        this.authentication = authentication;
        this.cookies = cookies;
        this.mapsKey = mapsKey;
    }

    @GetMapping("/csrf")
    CsrfResponse csrf(HttpServletRequest request, HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        var token = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
        return new CsrfResponse(token.getToken(), token.getHeaderName());
    }

    @GetMapping("/me")
    CurrentUserResponse me(Principal principal, HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        return new CurrentUserResponse(access.actor(principal), mapsKey);
    }

    @PostMapping("/refresh")
    ResponseEntity<Void> refresh(HttpServletRequest request, HttpServletResponse response) {
        var tokens = authentication.refresh(cookies.read(request, TokenCookies.REFRESH));
        if (tokens.isEmpty()) {
            cookies.clear(response);
            return ResponseEntity.status(401).build();
        }
        var pair = tokens.get();
        cookies.write(response, pair.accessToken(), pair.refreshToken(), pair.accessExpiry(), pair.refreshExpiry());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/logout")
    ResponseEntity<Void> logout(@AuthenticationPrincipal JwtPrincipal principal, HttpServletResponse response) {
        authentication.logout(principal.familyId());
        cookies.clear(response);
        return ResponseEntity.noContent().build();
    }
}
