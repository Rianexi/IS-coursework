package ru.itmo.paleo.dto.request;

public record SaveAccountRequest(Integer id, String login, String name, String role, String password,
                                 Boolean active, Integer organization, String position) {}
