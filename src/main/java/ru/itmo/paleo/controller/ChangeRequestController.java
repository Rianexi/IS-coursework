package ru.itmo.paleo.controller;

import java.security.Principal;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.itmo.paleo.dto.request.ChangeReviewRequest;
import ru.itmo.paleo.dto.request.ObjectChangeRequest;
import ru.itmo.paleo.dto.request.ObjectEditRequest;
import ru.itmo.paleo.dto.request.ResponsibilityRequest;
import ru.itmo.paleo.service.AccessService;
import ru.itmo.paleo.service.ChangeRequestService;

@RestController
@RequestMapping("/api/objects/{objectId}")
class ChangeRequestController {
    private final AccessService access;
    private final ChangeRequestService service;

    ChangeRequestController(AccessService access, ChangeRequestService service) {
        this.access = access;
        this.service = service;
    }

    @PostMapping("/edit")
    ResponseEntity<Void> edit(Principal principal, @PathVariable int objectId, @RequestBody ObjectEditRequest request) {
        service.edit(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/responsibility")
    ResponseEntity<Void> assign(Principal principal, @PathVariable int objectId, @RequestBody ResponsibilityRequest request) {
        service.assign(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/change")
    ResponseEntity<Void> propose(Principal principal, @PathVariable int objectId, @RequestBody ObjectChangeRequest request) {
        service.propose(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/approve-change")
    ResponseEntity<Void> approve(Principal principal, @PathVariable int objectId, @RequestBody ChangeReviewRequest request) {
        service.review(access.actor(principal), objectId, true, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/reject-change")
    ResponseEntity<Void> reject(Principal principal, @PathVariable int objectId, @RequestBody ChangeReviewRequest request) {
        service.review(access.actor(principal), objectId, false, request);
        return ResponseEntity.noContent().build();
    }
}
