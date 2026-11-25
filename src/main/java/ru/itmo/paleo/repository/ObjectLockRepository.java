package ru.itmo.paleo.repository;

import org.springframework.stereotype.Repository;

@Repository
public class ObjectLockRepository {
    private final JdbcStore db;

    public ObjectLockRepository(JdbcStore db) { this.db = db; }

    public void lock(int objectId) {
        db.scalar(Integer.class, "select id from \"PaleontologicalObject\" where id=? for update", objectId);
    }
}
