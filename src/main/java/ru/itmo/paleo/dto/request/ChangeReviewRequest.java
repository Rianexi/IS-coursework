package ru.itmo.paleo.dto.request;

public record ChangeReviewRequest(Integer id, String comment, Boolean confirm) {}
