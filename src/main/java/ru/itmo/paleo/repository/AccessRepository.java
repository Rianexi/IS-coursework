package ru.itmo.paleo.repository;

import java.util.List;
import org.springframework.stereotype.Repository;
import ru.itmo.paleo.domain.Actor;

@Repository
public class AccessRepository {

    private final JdbcStore db;

    public AccessRepository(JdbcStore db) { this.db = db; }

    public List<ActiveAccount> findActiveAccount(int accountId) {
        return db.rows(ActiveAccount.class, """
            select id, role::text, full_name from "User" where id=? and active
            """, accountId);
    }

    public List<Actor.Membership> memberships(int userId) {
        return db.rows(Actor.Membership.class, """
            select m.*, g.name as organization from "UserOrganization" m
            join "Organization" g on g.id=m.organization_id where m.user_id=? order by m.id
            """, userId);
    }

    public ActiveMembership activeMembership(int membership) {
        return db.one(ActiveMembership.class, """
            select m.*,u.role::text from "UserOrganization" m join "User" u on u.id=m.user_id
            where m.id=? and u.active
            """, membership);
    }

    public int organizationId(int membership) {
        return db.number("select organization_id from \"UserOrganization\" where id=?", membership);
    }

    public record ActiveAccount(int id, String role, String fullName) {}

    public record ActiveMembership(int id, String role) {}
}
