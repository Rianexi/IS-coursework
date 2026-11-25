package ru.itmo.paleo.domain;

import java.util.Map;
import java.util.TreeMap;

import static ru.itmo.paleo.domain.BusinessException.problem;

public enum EditableField {
    NAME("name", "Название", 255),
    DESCRIPTION("description", "Описание", 10000),
    TAXON("taxon", "Таксон", 255),
    CONDITION("condition", "Состояние", 10000),
    DISCOVERY_LOCATION("discovery_location", "Место находки", 500),
    DISCOVERY_DATE("discovery_date", "Дата находки", 10),
    DISCOVERY_DESCRIPTION("discovery_description", "Полевые сведения", 10000),
    COORDINATES("coordinates", "Координаты", 10000);

    private final String key;
    private final String label;
    private final int maxLength;

    EditableField(String key, String label, int maxLength) {
        this.key = key;
        this.label = label;
        this.maxLength = maxLength;
    }

    public String key() { return key; }

    public int maxLength() { return maxLength; }

    public static EditableField parse(String key) {
        for (var field : values()) {
            if (field.key.equals(key)) return field;
        }
        throw problem(400, "Поле недоступно для изменения");
    }

    public static Map<String, String> labels() {
        var labels = new TreeMap<String, String>();
        for (var field : values()) labels.put(field.key, field.label);
        return labels;
    }
}
