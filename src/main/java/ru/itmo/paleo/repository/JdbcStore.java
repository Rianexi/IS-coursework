package ru.itmo.paleo.repository;

import java.util.List;
import java.util.Objects;
import org.springframework.jdbc.core.DataClassRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import static ru.itmo.paleo.domain.BusinessException.problem;

@Repository
class JdbcStore {
    private final JdbcTemplate jdbc;

    JdbcStore(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    <T> List<T> rows(Class<T> projection, String sql, Object... args) {
        return jdbc.query(sql, DataClassRowMapper.newInstance(projection), args);
    }

    <T> T one(Class<T> projection, String sql, Object... args) {
        var rows = rows(projection, sql, args);
        if (rows.isEmpty()) throw problem(404, "Запись не найдена");
        return rows.getFirst();
    }

    <T> T scalar(Class<T> type, String sql, Object... args) {
        var rows = jdbc.queryForList(sql, type, args);
        if (rows.isEmpty()) throw problem(404, "Запись не найдена");
        return rows.getFirst();
    }

    void execute(String sql) {
        jdbc.execute(sql);
    }

    int number(String sql, Object... args) {
        return Objects.requireNonNull(jdbc.queryForObject(sql, Integer.class, args));
    }

    int write(String sql, Object... args) { return jdbc.update(sql, args); }

    void actor(int id) { jdbc.queryForObject("select set_config('app.user_id', ?, true)", String.class, String.valueOf(id)); }

}
