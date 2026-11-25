package ru.itmo.paleo.dto.response;

import ru.itmo.paleo.domain.Actor;

public record SessionResponse(Actor account, String mapsKey) {}
