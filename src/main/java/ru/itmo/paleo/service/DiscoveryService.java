package ru.itmo.paleo.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.itmo.paleo.domain.Actor;
import ru.itmo.paleo.dto.request.DiscoveryRequest;
import ru.itmo.paleo.dto.response.SubmissionResponse;
import ru.itmo.paleo.repository.AuditContext;
import ru.itmo.paleo.repository.DiscoveryRepository;

import static ru.itmo.paleo.domain.BusinessException.allow;
import static ru.itmo.paleo.domain.BusinessException.require;
import static ru.itmo.paleo.service.InputValidation.coordinates;
import static ru.itmo.paleo.service.InputValidation.date;
import static ru.itmo.paleo.service.InputValidation.decimal;
import static ru.itmo.paleo.service.InputValidation.number;
import static ru.itmo.paleo.service.InputValidation.positive;
import static ru.itmo.paleo.service.InputValidation.required;
import static ru.itmo.paleo.service.InputValidation.text;

@Service
@Transactional
public class DiscoveryService {
    private final DiscoveryRepository repository;
    private final AccessService access;
    private final AuditContext audit;
    private final ObjectMapper mapper;

    public DiscoveryService(DiscoveryRepository repository, AccessService access, AuditContext audit, ObjectMapper mapper) {
        this.repository = repository;
        this.access = access;
        this.audit = audit;
        this.mapper = mapper;
    }

    public List<SubmissionResponse> submissions(Actor a) {
        allow(a.admin() || Actor.PALEONTOLOGIST.equals(a.role()));
        return repository.submissions(a.admin(), a.id());
    }

    public int submit(Actor a, DiscoveryRequest f) {
        allow(Actor.PALEONTOLOGIST.equals(a.role()));
        int member=positive(f.discoverer(),"discoverer");
        allow(access.owns(a,member));
        validateDiscovery(f);
        audit.setActor(a.id());
        return repository.submit(member, serialize(f));
    }

    public int register(Actor a, DiscoveryRequest f) {
        allow(a.admin());
        validateDiscovery(f);
        audit.setActor(a.id());
        int submission=number(f.submission());
        int discoverer=positive(f.discoverer(),"discoverer");
        if (submission>0) {
            var row=repository.lockSubmission(submission);
            require(row.objectId()==null,"Сообщение уже зарегистрировано");
            require(row.authorMembershipId()==discoverer,"Проверьте автора сообщения");
        }
        var author=repository.paleontologist(discoverer);
        int inventorySequence=repository.nextInventorySequence();
        String inventory="PAL-"+LocalDate.now().getYear()+"-"+String.format("%05d",inventorySequence);
        int holder=positive(f.holder(),"holder");
        access.activeMembership(holder);
        int object=repository.registerObject(a.id(),text(f.name()),inventory,author.userId(),author.organizationId());
        repository.setObjectDetails(text(f.description()), text(f.taxon()), text(f.condition()), holder, holder, object);
        repository.setDiscoveryDetails(date(text(f.date())), decimal(text(f.latitude())), decimal(text(f.longitude())), text(f.location()), text(f.notes()), object);
        if (submission>0) repository.completeSubmission(object, submission);
        return object;
    }

    private void validateDiscovery(DiscoveryRequest f) {
        required(f.name(),"name",255);
        required(f.description(),"description",10000);
        required(f.taxon(),"taxon",255);
        required(f.condition(),"condition",10000);
        required(f.location(),"location",500);
        date(required(f.date(),"date",10));
        coordinates(required(f.latitude(),"latitude",20),required(f.longitude(),"longitude",20));
    }
    private String serialize(DiscoveryRequest request) {
        try {
            return mapper.writeValueAsString(request);
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            throw new IllegalStateException("Cannot serialize validated discovery", e);
        }
    }
}
