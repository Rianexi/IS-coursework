package ru.itmo.paleo.service;

import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.itmo.paleo.domain.Actor;
import ru.itmo.paleo.dto.request.SaveAccountRequest;
import ru.itmo.paleo.dto.request.SaveMembershipRequest;
import ru.itmo.paleo.dto.request.SaveOrganizationRequest;
import ru.itmo.paleo.dto.response.DirectoryResponse;
import ru.itmo.paleo.repository.AuditContext;
import ru.itmo.paleo.repository.DirectoryRepository;

import static ru.itmo.paleo.domain.BusinessException.allow;
import static ru.itmo.paleo.domain.BusinessException.require;
import static ru.itmo.paleo.service.InputValidation.number;
import static ru.itmo.paleo.service.InputValidation.positive;
import static ru.itmo.paleo.service.InputValidation.required;
import static ru.itmo.paleo.service.InputValidation.text;

@Service
@Transactional
public class DirectoryService {
    private final DirectoryRepository repository;
    private final AuditContext audit;
    private final PasswordEncoder passwords;

    public DirectoryService(DirectoryRepository repository, AuditContext audit, PasswordEncoder passwords) {
        this.repository = repository;
        this.audit = audit;
        this.passwords = passwords;
    }

    public DirectoryResponse directory(Actor a) {
        return new DirectoryResponse(repository.organizations(),
            repository.memberships(a.admin(), a.id()),
            a.admin()?repository.accounts():List.of());
    }

    public int saveOrganization(Actor actor, SaveOrganizationRequest request) {
        allow(actor.admin());
        audit.setActor(actor.id());
        int id = number(request.id());
        String name = required(request.name(), "name", 255);
        String type = required(request.type(), "type", 40);
        String address = text(request.address());
        String contact = text(request.contact());
        if (id > 0) {
            require(repository.updateOrganization(name, type, address, contact, id) == 1, "Организация не найдена");
            return id;
        }
        return repository.insertOrganization(name, type, address, contact);
    }

    public int saveAccount(Actor actor, SaveAccountRequest request) {
        allow(actor.admin());
        audit.setActor(actor.id());
        int id = number(request.id());
        String login = required(request.login(), "login", 100);
        String name = required(request.name(), "name", 255);
        String role = required(request.role(), "role", 30);
        String password = text(request.password());
        boolean active = !Boolean.FALSE.equals(request.active());
        if (id > 0) {
            require(id != actor.id() || (active && Actor.ADMIN.equals(role) && login.equals(repository.login(actor.id()))),
                "Нельзя изменить собственный логин, заблокировать себя или снять свою роль");
            String passwordHash = password.isEmpty() ? null : hash(password);
            require(repository.updateAccount(login, name, role, active, passwordHash, id) == 1, "Пользователь не найден");
            return id;
        }
        int user = repository.insertAccount(login, name, role, active, hash(password));
        repository.insertMembership(user, positive(request.organization(), "organization"),
            required(request.position(), "position", 150));
        return user;
    }

    public int saveMembership(Actor actor, SaveMembershipRequest request) {
        allow(actor.admin());
        audit.setActor(actor.id());
        return repository.saveMembership(positive(request.user(), "user"), positive(request.organization(), "organization"),
            required(request.position(), "position", 150));
    }

    private String hash(String pass) {
        require(pass.length()>=12 && pass.getBytes(java.nio.charset.StandardCharsets.UTF_8).length<=72,
            "Пароль должен содержать от 12 символов и занимать не более 72 байт");
        return passwords.encode(pass);
    }
}
