package ru.itmo.paleo.dto.response;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import java.math.BigDecimal;
import java.sql.Date;
import java.sql.Timestamp;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record SpecimenResponse(
    int id, String inventoryNumber, String name, String description,
    String taxon, String condition, String status, int responsibleUserOrganizationId,
    int currentUserOrganizationId, Timestamp createdAt, Timestamp updatedAt, Date discoveryDate,
    BigDecimal latitude, BigDecimal longitude, String discoveryLocation, String discoveryDescription,
    String discoverer, String discoveryOrganization, Integer discoveryOrganizationId, Integer discovererId,
    String currentOrganization, int currentOrganizationId, String responsibleOrganization, String responsibleEmployee
) {}
