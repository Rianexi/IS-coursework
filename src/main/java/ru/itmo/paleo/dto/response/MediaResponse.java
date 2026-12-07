package ru.itmo.paleo.dto.response;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;
import java.sql.Timestamp;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record MediaResponse(
    int id, int objectId, String mediaType, String fileUrl,
    Timestamp uploadedAt, Integer restorationId, String originalName
) {}
