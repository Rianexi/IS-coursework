package ru.itmo.paleo.dto.response;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;
import java.sql.Timestamp;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record AuditEntryResponse(
    int id, Integer userId, String action, String entityType,
    Integer entityId, Timestamp createdAt, String fullName, String beforeData,
    String afterData
) {}
