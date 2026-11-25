package ru.itmo.paleo.controller;

import java.security.Principal;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.itmo.paleo.dto.response.ActiveMovementResponse;
import ru.itmo.paleo.dto.response.AuditEntryResponse;
import ru.itmo.paleo.service.AccessService;
import ru.itmo.paleo.service.AuditService;
import ru.itmo.paleo.service.MovementService;

@RestController
@RequestMapping("/api")
class ActivityController {
    private final AccessService access;
    private final AuditService audit;
    private final MovementService movements;

    ActivityController(AccessService access, AuditService audit, MovementService movements) {
        this.access = access;
        this.audit = audit;
        this.movements = movements;
    }

    @GetMapping("/movements")
    List<ActiveMovementResponse> movements(Principal principal) {
        return movements.movements(access.actor(principal));
    }

    @GetMapping("/audit")
    List<AuditEntryResponse> audit(Principal principal) {
        return audit.list(access.actor(principal));
    }
}
