package ru.itmo.paleo.security;

import java.security.Principal;
import java.util.UUID;

public record JwtPrincipal(int accountId, UUID familyId) implements Principal {
    @Override public String getName() { return Integer.toString(accountId); }
}
