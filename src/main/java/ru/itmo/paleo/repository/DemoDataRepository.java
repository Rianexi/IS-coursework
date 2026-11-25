package ru.itmo.paleo.repository;

import org.springframework.stereotype.Repository;

@Repository
public class DemoDataRepository {

    private final JdbcStore db;

    public DemoDataRepository(JdbcStore db) { this.db = db; }

    public void lockInitialization() {
        db.execute("select pg_advisory_xact_lock(15691023)");
    }

    public int accountCount() {
        return db.number("select count(*)::int from \"User\"");
    }

    public int adminId() {
        return db.number("select id from \"User\" where login='admin'");
    }

    public int userId(int membership) {
        return db.number("select user_id from \"UserOrganization\" where id=?", membership);
    }

    public int organizationId(int membership) {
        return db.number("select organization_id from \"UserOrganization\" where id=?", membership);
    }

    public int insertOrganization(String name, String type) {
        return db.number("insert into \"Organization\"(name,type) values(?,cast(? as organization_type)) returning id", name, type);
    }

    public int insertUser(String login, String name, String role, String hash) {
        return db.number("""
            insert into "User"(login,full_name,role,password_hash) values(?,?,cast(? as user_role),?) returning id
            """, login, name, role, hash);
    }

    public int insertMembership(int user, int org, String position) {
        return db.number("""
            insert into "UserOrganization"(user_id,organization_id,position) values(?,?,?) returning id
            """, user, org, position);
    }

    public int initializeObject(String description, String taxon, int keeper, int current, int object) {
        return db.write("""
            update "PaleontologicalObject" set status='IN_STORAGE',description=?,taxon=?,condition='Требуется первичный осмотр',
              current_user_organization_id=?,responsible_user_organization_id=? where id=?
            """, description, taxon, keeper, current, object);
    }

    public int initializeDiscovery(String location, double latitude, double longitude, int id) {
        return db.write("""
            update "ObjectDiscovery" set discovery_date=date '2026-05-15',discovery_location=?,latitude=?,longitude=? where object_id=?
            """, location, latitude, longitude, id);
    }

}
