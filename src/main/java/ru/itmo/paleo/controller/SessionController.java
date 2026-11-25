package ru.itmo.paleo.controller;

import jakarta.servlet.http.HttpServletRequest;
import java.security.Principal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.itmo.paleo.dto.response.CsrfResponse;
import ru.itmo.paleo.dto.response.SessionResponse;
import ru.itmo.paleo.service.AccessService;

@RestController
@RequestMapping("/api")
class SessionController {
    private final AccessService access;
    private final String mapsKey;

    SessionController(AccessService access, @Value("${app.maps-key}") String mapsKey) {
        this.access = access;
        this.mapsKey = mapsKey;
    }

    @GetMapping("/csrf")
    CsrfResponse csrf(HttpServletRequest request) {
        var token = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
        return new CsrfResponse(token.getToken(), token.getHeaderName());
    }

    @GetMapping("/me")
    SessionResponse session(Principal principal) {
        return new SessionResponse(access.actor(principal), mapsKey);
    }
}
