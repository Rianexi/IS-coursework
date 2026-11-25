package ru.itmo.paleo.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import ru.itmo.paleo.domain.Actor;
import ru.itmo.paleo.dto.response.SpecimenResponse;
import ru.itmo.paleo.repository.AuditContext;
import ru.itmo.paleo.repository.ObjectLockRepository;

@Service
public class ObjectOperationContext {
    private final ObjectLockRepository objects;
    private final CollectionQueryService collection;
    private final AuditContext audit;

    public ObjectOperationContext(ObjectLockRepository objects, CollectionQueryService collection, AuditContext audit) {
        this.objects = objects;
        this.collection = collection;
        this.audit = audit;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public SpecimenResponse lock(Actor actor, int objectId) {
        objects.lock(objectId);
        var object = collection.object(actor, objectId);
        audit.setActor(actor.id());
        return object;
    }
}
