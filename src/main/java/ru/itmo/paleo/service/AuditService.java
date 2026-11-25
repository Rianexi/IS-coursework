package ru.itmo.paleo.service;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.itmo.paleo.domain.Actor;
import ru.itmo.paleo.dto.response.AuditEntryResponse;
import ru.itmo.paleo.repository.AuditRepository;

import static ru.itmo.paleo.domain.BusinessException.allow;

@Service
@Transactional(readOnly = true)
public class AuditService {
    private final AuditRepository repository;

    public AuditService(AuditRepository repository) {
        this.repository = repository;
    }

    public List<AuditEntryResponse> forObject(Integer object) {
        return repository.entries(object);
    }

    public List<AuditEntryResponse> list(Actor actor) {
        allow(actor.admin());
        return repository.entries(null);
    }
}
