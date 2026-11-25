package ru.itmo.paleo.service;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.itmo.paleo.domain.Actor;
import ru.itmo.paleo.domain.EditableField;
import ru.itmo.paleo.dto.response.ObjectDetailResponse;
import ru.itmo.paleo.dto.response.SpecimenResponse;
import ru.itmo.paleo.repository.CollectionReadRepository;

@Service
@Transactional(readOnly = true)
public class CollectionQueryService {
    private final CollectionReadRepository repository;
    private final AuditService audit;

    public CollectionQueryService(CollectionReadRepository repository, AuditService audit) {
        this.repository = repository;
        this.audit = audit;
    }

    public List<SpecimenResponse> objects(Actor a, String q, String status, Integer org, Integer finder, int page) {
        return repository.findVisible(a, q, status, org, finder, page);
    }

    public SpecimenResponse object(Actor a, int object) {
        return repository.getVisible(a, object);
    }

    public ObjectDetailResponse data(Actor a, int object) {
        var detail = object(a,object);
        return new ObjectDetailResponse(detail,
            repository.movements(object),
            repository.restorationRequests(object),
            repository.restorations(object),
            repository.changeRequests(object),
            repository.media(object),
            a.admin()? audit.forObject(object):List.of(),
            EditableField.labels());
    }

}
