package ru.itmo.paleo.dto.response;

public record AttachmentResponse(String name, String contentType, byte[] content) {}
