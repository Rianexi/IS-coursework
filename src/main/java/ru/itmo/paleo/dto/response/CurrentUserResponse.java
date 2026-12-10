package ru.itmo.paleo.dto.response;

import ru.itmo.paleo.domain.Actor;

public record CurrentUserResponse(Actor account, String mapsKey) {}
