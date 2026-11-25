package ru.itmo.paleo.repository;

import java.util.List;
import org.springframework.stereotype.Repository;
import ru.itmo.paleo.dto.response.ActiveMovementResponse;

@Repository
public class MovementRepository {

    private final JdbcStore db;

    public MovementRepository(JdbcStore db) { this.db = db; }

    public List<ActiveMovementResponse> active() {
        return db.rows(ActiveMovementResponse.class, """
            select v.id,v.object_id,v.status::text,v.reason,v.sent_at, o.name, o.inventory_number,
              source.name as source,destination.name as destination
            from "Movement" v join "PaleontologicalObject" o on o.id=v.object_id
            join "UserOrganization" s on s.id=v.source_user_organization_id
            join "UserOrganization" d on d.id=v.destination_user_organization_id
            join "Organization" source on source.id=s.organization_id
            join "Organization" destination on destination.id=d.organization_id
            where v.status in ('CREATED','IN_TRANSIT') order by v.id desc
            """);
    }

    public int markSent(int id) {
        return db.write("update \"Movement\" set status='IN_TRANSIT',sent_at=now() where id=?", id);
    }

    public int restorationReceipts(int id) {
        return db.number("select count(*)::int from \"Restoration\" where incoming_movement_id=?", id);
    }

    public int markReceived(int receiver, int movement) {
        return db.write("""
                update "Movement" set status='RECEIVED',received_at=now(),received_by_user_organization_id=? where id=?
                """, receiver, movement);
    }

    public int activeCount(int object) {
        return db.number("select count(*)::int from \"Movement\" where object_id=? and status in ('CREATED','IN_TRANSIT')", object);
    }

    public int registerMovement(int object, int destination, int actorId, String reason) {
        return db.number("select register_movement(?, ?, ?, ?)", object, destination, actorId, reason);
    }

    public MovementState lock(int object, int movement) {
        return db.one(MovementState.class, """
            select * from "Movement" where object_id=? and id=? for update
            """, object, movement);
    }

    public int source(int movement) {
        return db.number("""
            select source_user_organization_id from "Movement" where id=?
            """, movement);
    }

    public record MovementState(String status, int sourceUserOrganizationId, int destinationUserOrganizationId) {}
}
