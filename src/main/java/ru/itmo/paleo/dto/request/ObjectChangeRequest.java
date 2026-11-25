package ru.itmo.paleo.dto.request;

public record ObjectChangeRequest(String field, String value, String reason) {}
