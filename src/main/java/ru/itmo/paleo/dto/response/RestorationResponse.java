package ru.itmo.paleo.dto.response;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;
import java.sql.Timestamp;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record RestorationResponse(
    int id, int requestId, int objectId, int restorerUserOrganizationId,
    int organizationUserOrganizationId, String initialCondition, String performedWork, String result,
    Timestamp startedAt, Timestamp completedAt, String status, Timestamp createdAt,
    Timestamp verifiedAt, Integer incomingMovementId, Integer returnMovementId, String restorer,
    String laboratory
) {}
