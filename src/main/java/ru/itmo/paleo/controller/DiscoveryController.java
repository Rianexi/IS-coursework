package ru.itmo.paleo.controller;

import java.security.Principal;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.itmo.paleo.dto.request.DiscoveryRequest;
import ru.itmo.paleo.dto.response.IdResponse;
import ru.itmo.paleo.dto.response.SubmissionResponse;
import ru.itmo.paleo.service.AccessService;
import ru.itmo.paleo.service.DiscoveryService;

@RestController
@RequestMapping("/api/submissions")
class DiscoveryController {
    private final AccessService access;
    private final DiscoveryService discoveries;

    DiscoveryController(AccessService access, DiscoveryService discoveries) {
        this.access = access;
        this.discoveries = discoveries;
    }

    @GetMapping
    List<SubmissionResponse> list(Principal principal) {
        return discoveries.submissions(access.actor(principal));
    }

    @PostMapping
    IdResponse submit(Principal principal, @RequestBody DiscoveryRequest request) {
        return new IdResponse(discoveries.submit(access.actor(principal), request));
    }
}
