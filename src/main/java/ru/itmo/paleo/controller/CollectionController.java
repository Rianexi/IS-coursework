package ru.itmo.paleo.controller;

import java.security.Principal;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ru.itmo.paleo.dto.request.DiscoveryRequest;
import ru.itmo.paleo.dto.response.IdResponse;
import ru.itmo.paleo.dto.response.ObjectDetailResponse;
import ru.itmo.paleo.dto.response.SpecimenResponse;
import ru.itmo.paleo.service.AccessService;
import ru.itmo.paleo.service.CollectionQueryService;
import ru.itmo.paleo.service.DiscoveryService;

@RestController
@RequestMapping("/api/objects")
class CollectionController {
    private final AccessService access;
    private final CollectionQueryService collection;
    private final DiscoveryService discoveries;

    CollectionController(AccessService access, CollectionQueryService collection, DiscoveryService discoveries) {
        this.access = access;
        this.collection = collection;
        this.discoveries = discoveries;
    }

    @GetMapping
    List<SpecimenResponse> list(Principal principal, @RequestParam(defaultValue = "") String q,
        @RequestParam(defaultValue = "") String status, @RequestParam(required = false) Integer org,
        @RequestParam(required = false) Integer finder, @RequestParam(defaultValue = "0") int page) {
        return collection.objects(access.actor(principal), q, status, org, finder, page);
    }

    @GetMapping("/{id}")
    ObjectDetailResponse detail(Principal principal, @PathVariable int id) {
        return collection.data(access.actor(principal), id);
    }

    @PostMapping
    IdResponse register(Principal principal, @RequestBody DiscoveryRequest request) {
        return new IdResponse(discoveries.register(access.actor(principal), request));
    }

}
