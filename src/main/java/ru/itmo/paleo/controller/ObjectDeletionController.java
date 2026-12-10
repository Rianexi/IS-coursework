package ru.itmo.paleo.controller;

import java.security.Principal;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import ru.itmo.paleo.dto.request.DeleteObjectRequest;
import ru.itmo.paleo.service.AccessService;
import ru.itmo.paleo.service.ObjectDeletionService;

@RestController
@RequestMapping("/api/objects/{id}")
class ObjectDeletionController {
    private final AccessService access;
    private final ObjectDeletionService service;

    ObjectDeletionController(AccessService access, ObjectDeletionService service) {
        this.access = access;
        this.service = service;
    }

    @PostMapping("/delete")
    ResponseEntity<Void> delete(Principal principal, @PathVariable int id, @RequestBody DeleteObjectRequest request) {
        service.delete(access.actor(principal), id, request);
        return ResponseEntity.noContent().build();
    }
}
