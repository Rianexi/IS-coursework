package ru.itmo.paleo.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.itmo.paleo.domain.Actor;
import ru.itmo.paleo.repository.AccessRepository;

import static ru.itmo.paleo.domain.BusinessException.problem;

@Service
@Transactional(readOnly = true)
public class AccessService {
    private final AccessRepository repository;

    public AccessService(AccessRepository repository) {
        this.repository = repository;
    }

    public Actor actor(java.security.Principal principal) {
        int accountId = Integer.parseInt(principal.getName());
        var found = repository.findActiveAccount(accountId);
        if (found.isEmpty()) throw problem(401,"Учётная запись недоступна");
        var row=found.getFirst();
        return new Actor(row.id(), row.role(), row.fullName(), repository.memberships(row.id()));
    }

    AccessRepository.ActiveMembership activeMembership(int membership) {
        return repository.activeMembership(membership);
    }

    int member(Actor a, int organization) {
        return a.memberships().stream().filter(m->organization==0 || m.organizationId()==organization)
            .findFirst().map(Actor.Membership::id).orElseThrow(()->problem(403,"Для операции нужна связь с организацией"));
    }

    boolean owns(Actor a, int membership) {
        return a.memberships().stream().anyMatch(m->m.id()==membership);
    }

    int organization(int membership) {
        return repository.organizationId(membership);
    }
}
