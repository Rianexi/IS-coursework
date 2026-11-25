package ru.itmo.paleo.dto.response;

import java.util.List;

public record DirectoryResponse(List<OrganizationResponse> organizations, List<MembershipResponse> memberships,
    List<AccountResponse> accounts) {}
