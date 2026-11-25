package ru.itmo.paleo.repository;

import java.util.List;
import org.springframework.stereotype.Repository;
import ru.itmo.paleo.dto.response.AccountResponse;
import ru.itmo.paleo.dto.response.MembershipResponse;
import ru.itmo.paleo.dto.response.OrganizationResponse;

@Repository
public class DirectoryRepository {

    private final JdbcStore db;

    public DirectoryRepository(JdbcStore db) { this.db = db; }

    public List<OrganizationResponse> organizations() {
        return db.rows(OrganizationResponse.class, "select * from \"Organization\" order by name");
    }

    public List<MembershipResponse> memberships(boolean admin, int actorId) {
        return db.rows(MembershipResponse.class, """
                select m.id,m.user_id,m.organization_id,m.position,u.full_name,u.role::text,u.active,g.name as organization
                from "UserOrganization" m join "User" u on u.id=m.user_id
                join "Organization" g on g.id=m.organization_id
                where (? or u.role='PALEONTOLOGIST' or m.user_id=?) order by u.full_name,g.name
                """, admin, actorId);
    }

    public List<AccountResponse> accounts() {
        return db.rows(AccountResponse.class, "select id,login,full_name,active,role::text from \"User\" order by id");
    }

    public int updateOrganization(String name, String type, String address, String contact, int id) {
        return db.write("""
                        update "Organization" set name=?,type=cast(? as organization_type),address=?,contact_information=? where id=?
                        """, name, type, address, contact, id);
    }

    public int insertOrganization(String name, String type, String address, String contact) {
        return db.number("""
                    insert into "Organization"(name,type,address,contact_information)
                    values(?,cast(? as organization_type),?,?) returning id
                    """, name, type, address, contact);
    }

    public String login(int id) {
        return db.scalar(String.class, "select login from \"User\" where id=?", id);
    }

    public int updateAccount(String login, String name, String role, boolean active, String hash, int id) {
        return db.write("""
                        update "User" set login=?,full_name=?,role=cast(? as user_role),active=?,
                          password_hash=coalesce(?,password_hash) where id=?
                        """, login, name, role, active, hash, id);
    }

    public int insertAccount(String login, String name, String role, boolean active, String hash) {
        return db.number("""
                    insert into "User"(login,full_name,role,active,password_hash)
                    values(?,?,cast(? as user_role),?,?) returning id
                    """, login, name, role, active, hash);
    }

    public int insertMembership(int user, int organization, String position) {
        return db.write("insert into \"UserOrganization\"(user_id,organization_id,position) values(?,?,?)", user, organization, position);
    }

    public int saveMembership(int user, int organization, String position) {
        return db.number("""
                    insert into "UserOrganization"(user_id,organization_id,position) values(?,?,?)
                    on conflict(user_id,organization_id) do update set position=excluded.position returning id
                    """, user, organization, position);
    }

}
