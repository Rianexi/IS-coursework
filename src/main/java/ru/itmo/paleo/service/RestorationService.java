package ru.itmo.paleo.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.itmo.paleo.domain.Actor;
import ru.itmo.paleo.dto.request.RecordIdRequest;
import ru.itmo.paleo.dto.request.RestorationAssignmentRequest;
import ru.itmo.paleo.dto.request.RestorationFinishRequest;
import ru.itmo.paleo.dto.request.RestorationProgressRequest;
import ru.itmo.paleo.dto.request.RestorationReasonRequest;
import ru.itmo.paleo.dto.request.RestorationStartRequest;
import ru.itmo.paleo.repository.MovementRepository;
import ru.itmo.paleo.repository.RestorationRepository;

import static ru.itmo.paleo.domain.BusinessException.allow;
import static ru.itmo.paleo.domain.BusinessException.require;
import static ru.itmo.paleo.service.InputValidation.positive;
import static ru.itmo.paleo.service.InputValidation.required;

@Service
@Transactional
public class RestorationService {
    private final ObjectOperationContext context;
    private final RestorationRepository repository;
    private final AccessService access;
    private final MovementRepository movements;

    public RestorationService(ObjectOperationContext context, RestorationRepository repository, AccessService access, MovementRepository movements) {
        this.context = context;
        this.repository = repository;
        this.access = access;
        this.movements = movements;
    }

    public void request(Actor a, int object, RestorationReasonRequest f) {
        var item = context.lock(a, object);
        int currentOrg = item.currentOrganizationId();
        allow(a.admin() || Actor.MUSEUM.equals(a.role()));
        ensureNoRestoration(object);
        require(!"ARCHIVED".equals(item.status()),"Объект архивирован");
        require(movements.activeCount(object) == 0, "У объекта уже есть активное перемещение");
        repository.insertRequest(object, access.member(a,a.admin()?0:currentOrg), required(f.reason(),"reason",10000));
    }

    public void reject(Actor a, int object, RecordIdRequest input) {
        context.lock(a, object);
        allow(a.admin());
        int request = requireOpenRequest(object, input.id());
        repository.reject(access.member(a, 0), request);
    }

    public void approve(Actor a, int object, RestorationAssignmentRequest f) {
        context.lock(a, object);
        allow(a.admin());
        int request = requireOpenRequest(object, f.id());
        int reviewer=access.member(a,0);
        ensureNoRestoration(object);
        int restorer=positive(f.restorer(),"restorer");
        require(Actor.RESTORER.equals(access.activeMembership(restorer).role()),"Выберите реставратора");
        int movement=movements.registerMovement(object,restorer,a.id(),"Передача на реставрацию");
        int source=movements.source(movement);
        repository.approve(reviewer, restorer, request);
        repository.createWork(object, request, restorer, source, "Ожидается осмотр", movement);
    }

    private int requireOpenRequest(int object, Integer id) {
        int request = positive(id, "id");
        require("CREATED".equals(repository.lockRequest(object, request).status()), "Запрос уже рассмотрен");
        return request;
    }

    public void start(Actor a, int object, RestorationStartRequest input) {
        var item = context.lock(a, object);
        int id = positive(input.id(), "id");
        var work = assignedWork(a, object, id);
        require("WAITING".equals(work.status()) && item.currentUserOrganizationId() == work.restorerUserOrganizationId(),
            "Сначала подтвердите получение объекта");
        require(work.incomingMovementId() == null ||
            "RECEIVED".equals(movements.lock(object, work.incomingMovementId()).status()), "Получение ещё не подтверждено");
        require(Boolean.TRUE.equals(input.verified()), "Подтвердите соответствие объекта карточке");
        repository.start(required(input.condition(), "condition", 10000), id);
    }

    public void progress(Actor a, int object, RestorationProgressRequest input) {
        context.lock(a, object);
        int id = positive(input.id(), "id");
        requireInProgress(assignedWork(a, object, id));
        repository.saveProgress(required(input.work(), "work", 10000), id);
    }

    public void finish(Actor a, int object, RestorationFinishRequest input) {
        context.lock(a, object);
        int id = positive(input.id(), "id");
        requireInProgress(assignedWork(a, object, id));
        String result = required(input.result(), "result", 10000);
        repository.finish(required(input.work(), "work", 10000), result, id);
        repository.saveCondition(result, object);
    }

    public void returnObject(Actor a, int object, RecordIdRequest input) {
        context.lock(a, object);
        int id = positive(input.id(), "id");
        var work = assignedWork(a, object, id);
        require("COMPLETED".equals(work.status()) && work.returnMovementId() == null,
            "Возврат уже оформлен или работы не завершены");
        int movement = movements.registerMovement(object, work.organizationUserOrganizationId(),
            a.id(), "Возврат после реставрации");
        repository.linkReturn(movement, id);
    }

    private RestorationRepository.RestorationState assignedWork(Actor a, int object, int id) {
        var work = repository.lockRestoration(object, id);
        allow(Actor.RESTORER.equals(a.role()) && access.owns(a, work.restorerUserOrganizationId()));
        return work;
    }

    private void requireInProgress(RestorationRepository.RestorationState work) {
        require("IN_PROGRESS".equals(work.status()), "Работы ещё не начаты или уже завершены");
    }

    private void ensureNoRestoration(int object) {
        require(repository.openWorkCount(object)==0,"Сначала завершите текущую реставрацию и возврат");
    }
}
