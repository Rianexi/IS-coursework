package ru.itmo.paleo.dto.response;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import java.sql.Timestamp;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record ChangeRequestResponse(
    int id, int objectId, int authorUserOrganizationId, Integer reviewedByUserOrganizationId,
    String fieldName, String proposedValue, String reason, String status,
    Timestamp createdAt, Timestamp reviewedAt, String oldValue, String reviewedOldValue,
    String reviewComment
) {}
