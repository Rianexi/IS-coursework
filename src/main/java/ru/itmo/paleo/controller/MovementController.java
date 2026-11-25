package ru.itmo.paleo.controller;

import java.security.Principal;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.itmo.paleo.dto.request.MovementRequest;
import ru.itmo.paleo.dto.request.RecordIdRequest;
import ru.itmo.paleo.service.AccessService;
import ru.itmo.paleo.service.MovementService;

@RestController
@RequestMapping("/api/objects/{objectId}")
class MovementController {
    private final AccessService access;
    private final MovementService service;

    MovementController(AccessService access, MovementService service) {
        this.access = access;
        this.service = service;
    }

    @PostMapping("/move")
    ResponseEntity<Void> create(Principal principal, @PathVariable int objectId, @RequestBody MovementRequest request) {
        service.create(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/send")
    ResponseEntity<Void> send(Principal principal, @PathVariable int objectId, @RequestBody RecordIdRequest request) {
        service.send(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/receive")
    ResponseEntity<Void> receive(Principal principal, @PathVariable int objectId, @RequestBody RecordIdRequest request) {
        service.receive(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }
}
