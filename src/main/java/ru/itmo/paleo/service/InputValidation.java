package ru.itmo.paleo.service;

import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;

import static ru.itmo.paleo.domain.BusinessException.problem;
import static ru.itmo.paleo.domain.BusinessException.require;

final class InputValidation {
    private InputValidation() {}

    static String text(String input) { return input == null ? "" : input.strip(); }
    static int number(Integer input) { return input == null ? 0 : input; }

    static String required(String raw, String field, int limit) {
        String input = text(raw);
        require(!input.isEmpty() && input.length() <= limit, "Проверьте поле «" + field + "»");
        return input;
    }

    static int positive(Integer input, String field) {
        int result = number(input);
        require(result > 0, "Выберите значение поля «" + field + "»");
        return result;
    }

    static Date date(String input) {
        try {
            LocalDate parsed=LocalDate.parse(input);
            require(!parsed.isAfter(LocalDate.now()) && parsed.getYear()>0,"Проверьте дату находки");
            return Date.valueOf(parsed);
        } catch (java.time.DateTimeException e) { throw problem(400,"Введите корректную дату находки"); }
    }

    static BigDecimal decimal(String input) {
        try { return new BigDecimal(input); }
        catch (NumberFormatException e) { throw problem(400,"Введите координаты числами"); }
    }

    static void coordinates(String lat, String lon) {
        require(decimal(lat).abs().compareTo(BigDecimal.valueOf(90))<=0
            && decimal(lon).abs().compareTo(BigDecimal.valueOf(180))<=0,"Координаты вне допустимого диапазона");
    }
}
