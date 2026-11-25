package ru.itmo.paleo.dto.response;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import java.sql.Timestamp;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record AuditEntryResponse(
    int id, Integer userId, String action, String entityType,
    Integer entityId, Timestamp createdAt, String fullName, String beforeData,
    String afterData
) {}
