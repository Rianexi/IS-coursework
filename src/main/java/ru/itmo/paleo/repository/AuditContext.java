package ru.itmo.paleo.repository;

import org.springframework.stereotype.Repository;

@Repository
public class AuditContext {
    private final JdbcStore db;

    public AuditContext(JdbcStore db) { this.db = db; }

    public void setActor(int actorId) { db.actor(actorId); }
}
