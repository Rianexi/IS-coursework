package ru.itmo.paleo.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.itmo.paleo.domain.Actor;
import ru.itmo.paleo.dto.request.DeleteObjectRequest;
import ru.itmo.paleo.repository.MovementRepository;
import ru.itmo.paleo.repository.ObjectDeletionRepository;
import ru.itmo.paleo.repository.RestorationRepository;
import static ru.itmo.paleo.domain.BusinessException.allow;
import static ru.itmo.paleo.domain.BusinessException.require;
import static ru.itmo.paleo.service.InputValidation.required;

@Service
@Transactional
public class ObjectDeletionService {
    private final ObjectOperationContext context;
    private final ObjectDeletionRepository repository;
    private final MovementRepository movements;
    private final RestorationRepository restorations;

    public ObjectDeletionService(ObjectOperationContext context, ObjectDeletionRepository repository,
                                 MovementRepository movements, RestorationRepository restorations) {
        this.context = context;
        this.repository = repository;
        this.movements = movements;
        this.restorations = restorations;
    }

    public void delete(Actor actor, int id, DeleteObjectRequest request) {
        allow(actor.admin());
        var object = context.lock(actor, id);
        require(object.inventoryNumber().equals(required(request.inventoryNumber(), "inventoryNumber", 100)),
            "Введите точный инвентарный номер находки");
        require(movements.activeCount(id) == 0, "Сначала завершите активное перемещение находки");
        require(restorations.openWorkCount(id) == 0, "Сначала завершите реставрацию и возврат находки");
        require(repository.pendingRequests(id) == 0, "Сначала рассмотрите открытые запросы по находке");
        repository.delete(id);
    }
}
