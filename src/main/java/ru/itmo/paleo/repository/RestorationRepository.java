package ru.itmo.paleo.repository;

import org.springframework.stereotype.Repository;

@Repository
public class RestorationRepository {

    private final JdbcStore db;

    public RestorationRepository(JdbcStore db) { this.db = db; }

    public int insertRequest(int object, int requestedBy, String reason) {
        return db.write("""
            insert into "RestorationRequest"(object_id,requested_by_user_organization_id,reason) values(?,?,?)
            """, object, requestedBy, reason);
    }

    public int reject(int admin, int request) {
        return db.write("""
                update "RestorationRequest" set status='REJECTED',reviewed_by_user_organization_id=?,reviewed_at=now()
                where id=?
                """, admin, request);
    }

    public int approve(int admin, int restorer, int request) {
        return db.write("""
            update "RestorationRequest" set status='APPROVED',reviewed_by_user_organization_id=?,reviewed_at=now(),
                restorer_user_organization_id=? where id=?
            """, admin, restorer, request);
    }

    public int createWork(int object, int request, int restorer, int source, String initial, int movement) {
        return db.write("""
            insert into "Restoration"(object_id,request_id,restorer_user_organization_id,
              organization_user_organization_id,initial_condition,incoming_movement_id)
            values(?,?,?,?,?,?)
            """, object, request, restorer, source, initial, movement);
    }

    public int start(String condition, int restoration) {
        return db.write("""
                    update "Restoration" set status='IN_PROGRESS',initial_condition=?,started_at=now(),verified_at=now() where id=?
                    """, condition, restoration);
    }

    public int saveProgress(String work, int restoration) {
        return db.write("update \"Restoration\" set performed_work=? where id=?", work, restoration);
    }

    public int finish(String work, String result, int restoration) {
        return db.write("""
                    update "Restoration" set performed_work=?,result=?,status='COMPLETED',completed_at=now() where id=?
                    """, work, result, restoration);
    }

    public int saveCondition(String result, int object) {
        return db.write("update \"PaleontologicalObject\" set condition=?,updated_at=now() where id=?", result, object);
    }

    public int linkReturn(int movement, int restoration) {
        return db.write("update \"Restoration\" set return_movement_id=? where id=?", movement, restoration);
    }

    public int openWorkCount(int object) {
        return db.number("""
            select count(*)::int from "Restoration" r left join "Movement" v on v.id=r.return_movement_id
            where r.object_id=? and (r.status in ('WAITING','IN_PROGRESS') or
            (r.status='COMPLETED' and v.status is distinct from 'RECEIVED'))
            """, object);
    }

    public RestorationRequestState lockRequest(int object, int request) {
        return db.one(RestorationRequestState.class, """
            select * from "RestorationRequest" where object_id=? and id=? for update
            """, object, request);
    }

    public RestorationState lockRestoration(int object, int restoration) {
        return db.one(RestorationState.class, """
            select * from "Restoration" where object_id=? and id=? for update
            """, object, restoration);
    }

    public record RestorationRequestState(String status) {}

    public record RestorationState(String status, int restorerUserOrganizationId, int organizationUserOrganizationId,
                                   Integer incomingMovementId, Integer returnMovementId) {}
}
