package ru.itmo.paleo.service;

import java.util.List;
import java.util.Objects;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.itmo.paleo.domain.Actor;
import ru.itmo.paleo.domain.EditableField;
import ru.itmo.paleo.dto.request.ChangeReviewRequest;
import ru.itmo.paleo.dto.request.ObjectChangeRequest;
import ru.itmo.paleo.dto.request.ObjectEditRequest;
import ru.itmo.paleo.dto.request.ResponsibilityRequest;
import ru.itmo.paleo.dto.response.SpecimenResponse;
import ru.itmo.paleo.repository.ChangeRequestRepository;

import static ru.itmo.paleo.domain.BusinessException.allow;
import static ru.itmo.paleo.domain.BusinessException.problem;
import static ru.itmo.paleo.domain.BusinessException.require;
import static ru.itmo.paleo.service.InputValidation.coordinates;
import static ru.itmo.paleo.service.InputValidation.date;
import static ru.itmo.paleo.service.InputValidation.decimal;
import static ru.itmo.paleo.service.InputValidation.positive;
import static ru.itmo.paleo.service.InputValidation.required;
import static ru.itmo.paleo.service.InputValidation.text;

@Service
@Transactional
public class ChangeRequestService {
    private final ObjectOperationContext context;
    private final ChangeRequestRepository repository;
    private final AccessService access;

    public ChangeRequestService(ObjectOperationContext context, ChangeRequestRepository repository, AccessService access) {
        this.context = context;
        this.repository = repository;
        this.access = access;
    }

    public void propose(Actor a, int object, ObjectChangeRequest f) {
        var item = context.lock(a, object);
        allow(Actor.MUSEUM.equals(a.role()) || Actor.RESTORER.equals(a.role()));
        if (Actor.RESTORER.equals(a.role())) ensureAssigned(a,object);
        var field = EditableField.parse(text(f.field()));
        var proposed=validatedValue(field, f.value());
        repository.propose(object, requestAuthor(a, object, item), field.key(), proposed, oldValue(item,field), required(f.reason(),"reason",10000));
    }

    public void edit(Actor a, int object, ObjectEditRequest f) {
        context.lock(a, object);
        allow(a.admin());
        var field = EditableField.parse(text(f.field()));
        updateField(object,field,validatedValue(field, f.value()));
    }

    public void assign(Actor a, int object, ResponsibilityRequest f) {
        context.lock(a, object);
        allow(a.admin());
        int holder=access.activeMembership(positive(f.holder(),"holder")).id();
        repository.assign(holder, object);
    }

    private void ensureAssigned(Actor a,int object) {
        allow(repository.assignedCount(object, a.id())>0);
    }

    private int requestAuthor(Actor a,int object,SpecimenResponse item) {
        if (Actor.RESTORER.equals(a.role())) {
            return repository.lastAssignedMembership(object, a.id());
        }
        int current=item.currentOrganizationId();
        int responsible=access.organization(item.responsibleUserOrganizationId());
        return a.memberships().stream()
            .filter(m->List.of(current,responsible).contains(m.organizationId()))
            .findFirst().map(Actor.Membership::id).orElseThrow(()->problem(403,"Объект не относится к вашей организации"));
    }

    private String oldValue(SpecimenResponse item, EditableField field) {
        return switch (field) {
            case NAME -> item.name();
            case DESCRIPTION -> item.description();
            case TAXON -> item.taxon();
            case CONDITION -> item.condition();
            case DISCOVERY_LOCATION -> item.discoveryLocation();
            case DISCOVERY_DATE -> Objects.toString(item.discoveryDate(), null);
            case DISCOVERY_DESCRIPTION -> item.discoveryDescription();
            case COORDINATES -> item.latitude() == null ? null : item.latitude() + ", " + item.longitude();
        };
    }

    private String validatedValue(EditableField field, String proposed) {
        String input = required(proposed, "value", field.maxLength());
        if (field == EditableField.DISCOVERY_DATE) {
            date(input);
        } else if (field == EditableField.COORDINATES) {
            String[] pair = input.split(",", -1);
            require(pair.length == 2, "Введите широту и долготу через запятую");
            coordinates(pair[0].strip(), pair[1].strip());
        }
        return input;
    }

    private void updateField(int object, EditableField field, String proposed) {
        int updated = switch (field) {
            case NAME, DESCRIPTION, TAXON, CONDITION -> repository.updateObjectField(field, proposed, object);
            case DISCOVERY_DATE -> repository.updateDiscoveryField(field, date(proposed), object);
            case DISCOVERY_LOCATION, DISCOVERY_DESCRIPTION -> repository.updateDiscoveryField(field, proposed, object);
            case COORDINATES -> {
                String[] pair = proposed.split(",");
                yield repository.updateCoordinates(decimal(pair[0].strip()), decimal(pair[1].strip()), object);
            }
        };
        require(updated == 1, "Карточка не содержит сведений о находке");
    }

    public void review(Actor a, int object, boolean approve, ChangeReviewRequest f) {
        var item = context.lock(a, object);
        allow(a.admin());
        int request=positive(f.id(),"id");
        var row=repository.lock(object,request);
        require("CREATED".equals(row.status()),"Запрос уже рассмотрен");
        EditableField field = EditableField.parse(row.fieldName());
        String old=oldValue(item,field);
        if (approve) {
            require(Objects.equals(row.oldValue(),old) || Boolean.TRUE.equals(f.confirm()),
                "Значение изменилось после подачи запроса. Проверьте его и подтвердите применение");
            updateField(object,field,row.proposedValue());
        }
        repository.review(approve?"APPROVED":"REJECTED", access.member(a,0), approve?text(f.comment()):required(f.comment(),"comment",10000), old, request);
    }
}
