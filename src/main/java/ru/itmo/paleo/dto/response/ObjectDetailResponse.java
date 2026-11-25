package ru.itmo.paleo.dto.response;

import java.util.List;
import java.util.Map;

public record ObjectDetailResponse(SpecimenResponse object, List<MovementResponse> movements,
    List<RestorationRequestResponse> restorationRequests, List<RestorationResponse> restorations,
    List<ChangeRequestResponse> changes, List<MediaResponse> media, List<AuditEntryResponse> audit,
    Map<String,String> fields) {}
