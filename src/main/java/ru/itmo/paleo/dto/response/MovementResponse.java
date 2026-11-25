package ru.itmo.paleo.dto.response;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import java.sql.Timestamp;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record MovementResponse(
    int id, int objectId, int sourceUserOrganizationId, int destinationUserOrganizationId,
    int initiatedByUserOrganizationId, Integer receivedByUserOrganizationId, Timestamp sentAt, Timestamp receivedAt,
    String reason, String status, Timestamp createdAt, String source,
    String destination, String initiator, String sourceEmployee, String destinationEmployee,
    String receiver
) {}
