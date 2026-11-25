package ru.itmo.paleo.domain;

import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import java.util.List;

public record Actor(int id, String role, String name, List<Membership> memberships) {
    public static final String ADMIN = "ADMIN", MUSEUM = "MUSEUM_EMPLOYEE",
        RESTORER = "RESTORER", PALEONTOLOGIST = "PALEONTOLOGIST";

    public boolean admin() { return ADMIN.equals(role); }

    @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
    public record Membership(int id, int userId, int organizationId, String position, String organization) {}
}
