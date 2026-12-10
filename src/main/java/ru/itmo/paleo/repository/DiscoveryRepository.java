package ru.itmo.paleo.repository;

import java.math.BigDecimal;
import java.sql.Date;
import java.util.List;
import org.springframework.stereotype.Repository;
import ru.itmo.paleo.dto.response.SubmissionResponse;

@Repository
public class DiscoveryRepository {

    private final JdbcStore db;

    public DiscoveryRepository(JdbcStore db) { this.db = db; }

    public List<SubmissionResponse> submissions(boolean admin, int actorId) {
        return db.rows(SubmissionResponse.class, """
            select s.id,s.payload::text,s.object_id,s.created_at,(o.deleted_at is not null) as deleted,m.id as membership,u.full_name,g.name as organization
            from "DiscoverySubmission" s join "UserOrganization" m on m.id=s.author_membership_id
            join "User" u on u.id=m.user_id join "Organization" g on g.id=m.organization_id
            left join "PaleontologicalObject" o on o.id=s.object_id
            where (? or m.user_id=?) order by s.id desc
            """, admin, actorId);
    }

    public int submit(int member, String payload) {
        return db.number("""
            insert into "DiscoverySubmission"(author_membership_id,payload) values(?,cast(? as jsonb)) returning id
            """, member, payload);
    }

    public SubmissionState lockSubmission(int submission) {
        return db.one(SubmissionState.class, "select * from \"DiscoverySubmission\" where id=? for update", submission);
    }

    public Discoverer paleontologist(int discoverer) {
        return db.one(Discoverer.class, """
            select m.* from "UserOrganization" m join "User" u on u.id=m.user_id
            where m.id=? and u.role='PALEONTOLOGIST'
            """, discoverer);
    }

    public int nextInventorySequence() {
        return db.number("select nextval('inventory_serial')::int");
    }

    public int setObjectDetails(String description, String taxon, String condition, int keeper, int initialLocation, int object) {
        return db.write("""
            update "PaleontologicalObject" set description=?,taxon=?,condition=?,
            responsible_user_organization_id=?,current_user_organization_id=? where id=?
            """, description, taxon, condition, keeper, initialLocation, object);
    }

    public int setDiscoveryDetails(Date date, BigDecimal latitude, BigDecimal longitude, String location, String notes, int object) {
        return db.write("""
            update "ObjectDiscovery" set discovery_date=?, latitude=?, longitude=?,
            discovery_location=?, discovery_description=? where object_id=?
            """, date, latitude, longitude, location, notes, object);
    }

    public int completeSubmission(int object, int submission) {
        return db.write("update \"DiscoverySubmission\" set object_id=? where id=?", object, submission);
    }

    public int registerObject(int admin, String name, String inventory, int user, int organization) {
        return db.number("select register_object(?, ?, ?, ?, ?)", admin, name, inventory, user, organization);
    }

    public record SubmissionState(Integer objectId, int authorMembershipId) {}

    public record Discoverer(int userId, int organizationId) {}
}
