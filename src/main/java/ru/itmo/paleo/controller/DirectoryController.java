package ru.itmo.paleo.controller;

import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.itmo.paleo.dto.request.SaveAccountRequest;
import ru.itmo.paleo.dto.request.SaveMembershipRequest;
import ru.itmo.paleo.dto.request.SaveOrganizationRequest;
import ru.itmo.paleo.dto.response.DirectoryResponse;
import ru.itmo.paleo.dto.response.IdResponse;
import ru.itmo.paleo.service.AccessService;
import ru.itmo.paleo.service.DirectoryService;

@RestController
@RequestMapping("/api/directory")
class DirectoryController {
    private final AccessService access;
    private final DirectoryService directory;

    DirectoryController(AccessService access, DirectoryService directory) {
        this.access = access;
        this.directory = directory;
    }

    @GetMapping
    DirectoryResponse list(Principal principal) {
        return directory.directory(access.actor(principal));
    }

    @PostMapping("/organization")
    IdResponse saveOrganization(Principal principal, @RequestBody SaveOrganizationRequest request) {
        return new IdResponse(directory.saveOrganization(access.actor(principal), request));
    }

    @PostMapping("/account")
    IdResponse saveAccount(Principal principal, @RequestBody SaveAccountRequest request) {
        return new IdResponse(directory.saveAccount(access.actor(principal), request));
    }

    @PostMapping("/membership")
    IdResponse saveMembership(Principal principal, @RequestBody SaveMembershipRequest request) {
        return new IdResponse(directory.saveMembership(access.actor(principal), request));
    }
}
