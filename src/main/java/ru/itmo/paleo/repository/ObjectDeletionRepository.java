package ru.itmo.paleo.repository;

import org.springframework.stereotype.Repository;

@Repository
public class ObjectDeletionRepository {
    private final JdbcStore db;

    public ObjectDeletionRepository(JdbcStore db) { this.db = db; }

    public int pendingRequests(int object) {
        return db.number("""
            select (select count(*) from "RestorationRequest" where object_id=? and status='CREATED')::int
                 + (select count(*) from "ChangeRequest" where object_id=? and status='CREATED')::int
            """, object, object);
    }

    public void delete(int object) {
        db.write("update \"PaleontologicalObject\" set deleted_at=now(),status='ARCHIVED',updated_at=now() where id=?", object);
    }
}
