package ru.itmo.paleo.dto.response;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record MembershipResponse(
    int id, int userId, int organizationId, String position,
    String fullName, String role, boolean active, String organization
) {}
