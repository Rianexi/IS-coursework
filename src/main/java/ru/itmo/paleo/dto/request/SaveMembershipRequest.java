package ru.itmo.paleo.dto.request;

public record SaveMembershipRequest(Integer user, Integer organization, String position) {}
