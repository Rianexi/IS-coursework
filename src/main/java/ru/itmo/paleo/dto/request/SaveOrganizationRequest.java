package ru.itmo.paleo.dto.request;

public record SaveOrganizationRequest(Integer id, String name, String type, String address, String contact) {}
