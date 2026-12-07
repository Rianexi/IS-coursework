package ru.itmo.paleo.dto.response;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;
import java.sql.Timestamp;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record ActiveMovementResponse(
    int id, int objectId, String status, String reason,
    Timestamp sentAt, String name, String inventoryNumber, String source,
    String destination
) {}
