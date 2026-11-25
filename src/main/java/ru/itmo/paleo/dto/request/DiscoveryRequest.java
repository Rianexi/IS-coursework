package ru.itmo.paleo.dto.request;

public record DiscoveryRequest(String name, String taxon, Integer discoverer, Integer holder,
    Integer submission, String date, String location, String latitude, String longitude, String description,
    String condition, String notes) {}
