package ru.itmo.paleo.service;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.itmo.paleo.domain.Actor;
import ru.itmo.paleo.dto.request.MovementRequest;
import ru.itmo.paleo.dto.request.RecordIdRequest;
import ru.itmo.paleo.dto.response.ActiveMovementResponse;
import ru.itmo.paleo.repository.MovementRepository;
import ru.itmo.paleo.repository.RestorationRepository;

import static ru.itmo.paleo.domain.BusinessException.allow;
import static ru.itmo.paleo.domain.BusinessException.require;
import static ru.itmo.paleo.service.InputValidation.positive;
import static ru.itmo.paleo.service.InputValidation.required;

@Service
@Transactional
public class MovementService {
    private final ObjectOperationContext context;
    private final MovementRepository repository;
    private final AccessService access;
    private final RestorationRepository restorations;

    public MovementService(ObjectOperationContext context, MovementRepository repository,
                           AccessService access, RestorationRepository restorations) {
        this.context = context;
        this.repository = repository;
        this.access = access;
        this.restorations = restorations;
    }

    public void create(Actor actor, int objectId, MovementRequest request) {
        context.lock(actor, objectId);
        allow(actor.admin());
        require(restorations.openWorkCount(objectId) == 0, "Сначала завершите текущую реставрацию и возврат");
        int destination = positive(request.destination(), "destination");
        access.activeMembership(destination);
        repository.registerMovement(objectId, destination, actor.id(), required(request.reason(), "reason", 10000));
    }

    public List<ActiveMovementResponse> movements(Actor actor) {
        allow(actor.admin());
        return repository.active();
    }

    public void send(Actor actor, int objectId, RecordIdRequest request) {
        context.lock(actor, objectId);
        int movement = positive(request.id(), "id");
        var transfer = repository.lock(objectId, movement);
        int source = access.organization(transfer.sourceUserOrganizationId());
        allow(actor.admin() || actor.memberships().stream().anyMatch(member -> member.organizationId() == source));
        require("CREATED".equals(transfer.status()), "Передача уже отправлена или завершена");
        repository.markSent(movement);
    }

    public void receive(Actor actor, int objectId, RecordIdRequest request) {
        context.lock(actor, objectId);
        int movement = positive(request.id(), "id");
        var transfer = repository.lock(objectId, movement);
        int destination = transfer.destinationUserOrganizationId();
        if (repository.restorationReceipts(movement) > 0) {
            allow(access.owns(actor, destination) && Actor.RESTORER.equals(actor.role()));
        }
        int receiver = access.member(actor, access.organization(destination));
        require("IN_TRANSIT".equals(transfer.status()), "Подтверждение возможно после отправки");
        repository.markReceived(receiver, movement);
    }
}
