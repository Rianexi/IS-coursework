package ru.itmo.paleo.dto.response;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import java.sql.Timestamp;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record RestorationRequestResponse(
    int id, int objectId, int requestedByUserOrganizationId, Integer reviewedByUserOrganizationId,
    Integer restorerUserOrganizationId, String reason, String status, Timestamp createdAt,
    Timestamp reviewedAt
) {}
