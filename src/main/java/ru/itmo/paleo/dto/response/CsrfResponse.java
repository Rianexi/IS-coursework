package ru.itmo.paleo.dto.response;

public record CsrfResponse(String token, String header) {}
