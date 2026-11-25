package ru.itmo.paleo.controller;

import java.security.Principal;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.itmo.paleo.dto.request.RecordIdRequest;
import ru.itmo.paleo.dto.request.RestorationAssignmentRequest;
import ru.itmo.paleo.dto.request.RestorationFinishRequest;
import ru.itmo.paleo.dto.request.RestorationProgressRequest;
import ru.itmo.paleo.dto.request.RestorationReasonRequest;
import ru.itmo.paleo.dto.request.RestorationStartRequest;
import ru.itmo.paleo.service.AccessService;
import ru.itmo.paleo.service.RestorationService;

@RestController
@RequestMapping("/api/objects/{objectId}")
class RestorationController {
    private final AccessService access;
    private final RestorationService service;

    RestorationController(AccessService access, RestorationService service) {
        this.access = access;
        this.service = service;
    }

    @PostMapping("/request-restoration")
    ResponseEntity<Void> request(Principal principal, @PathVariable int objectId, @RequestBody RestorationReasonRequest request) {
        service.request(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/approve-restoration")
    ResponseEntity<Void> approve(Principal principal, @PathVariable int objectId, @RequestBody RestorationAssignmentRequest request) {
        service.approve(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/reject-restoration")
    ResponseEntity<Void> reject(Principal principal, @PathVariable int objectId, @RequestBody RecordIdRequest request) {
        service.reject(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/start-restoration")
    ResponseEntity<Void> start(Principal principal, @PathVariable int objectId, @RequestBody RestorationStartRequest request) {
        service.start(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/progress-restoration")
    ResponseEntity<Void> progress(Principal principal, @PathVariable int objectId, @RequestBody RestorationProgressRequest request) {
        service.progress(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/finish-restoration")
    ResponseEntity<Void> finish(Principal principal, @PathVariable int objectId, @RequestBody RestorationFinishRequest request) {
        service.finish(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/return-restoration")
    ResponseEntity<Void> returnObject(Principal principal, @PathVariable int objectId, @RequestBody RecordIdRequest request) {
        service.returnObject(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }
}
