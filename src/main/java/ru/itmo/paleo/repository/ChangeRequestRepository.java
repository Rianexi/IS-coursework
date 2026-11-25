package ru.itmo.paleo.repository;

import java.math.BigDecimal;
import org.springframework.stereotype.Repository;
import ru.itmo.paleo.domain.EditableField;

@Repository
public class ChangeRequestRepository {

    private final JdbcStore db;

    public ChangeRequestRepository(JdbcStore db) { this.db = db; }

    public int propose(int object, int author, String field, String proposal, String previous, String reason) {
        return db.write("""
            insert into "ChangeRequest"(object_id,author_user_organization_id,field_name,proposed_value,old_value,reason)
            values(?,?,?,?,?,?)
            """, object, author, field, proposal, previous, reason);
    }

    public int assign(int holder, int object) {
        return db.write("""
            update "PaleontologicalObject" set responsible_user_organization_id=?,updated_at=now() where id=?
            """, holder, object);
    }

    public int assignedCount(int object, int actorId) {
        return db.number("""
            select count(*)::int from "Restoration" r join "UserOrganization" m on m.id=r.restorer_user_organization_id
            where r.object_id=? and m.user_id=?
            """, object, actorId);
    }

    public int lastAssignedMembership(int object, int actorId) {
        return db.number("""
                select r.restorer_user_organization_id from "Restoration" r
                join "UserOrganization" m on m.id=r.restorer_user_organization_id
                where r.object_id=? and m.user_id=? order by r.id desc limit 1
                """, object, actorId);
    }

    public int updateObjectField(EditableField field, String proposal, int object) {
        return db.write("update \"PaleontologicalObject\" set " + field.key() + "=?,updated_at=now() where id=?", proposal, object);
    }

    public int updateDiscoveryField(EditableField field, Object value, int object) {
        return db.write("update \"ObjectDiscovery\" set " + field.key() + "=? where object_id=?", value, object);
    }

    public int updateCoordinates(BigDecimal latitude, BigDecimal longitude, int object) {
        return db.write("update \"ObjectDiscovery\" set latitude=?,longitude=? where object_id=?", latitude, longitude, object);
    }

    public int review(String status, int reviewer, String comment, String previous, int request) {
        return db.write("""
            update "ChangeRequest" set status=cast(? as change_request_status), reviewed_by_user_organization_id=?,
              reviewed_at=now(),review_comment=?,reviewed_old_value=? where id=?
            """, status, reviewer, comment, previous, request);
    }

    public ChangeState lock(int object, int request) {
        return db.one(ChangeState.class, """
            select * from "ChangeRequest" where object_id=? and id=? for update
            """, object, request);
    }

    public record ChangeState(String status, String fieldName, String proposedValue, String oldValue) {}
}
