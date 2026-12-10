package ru.itmo.paleo.repository;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import ru.itmo.paleo.domain.Actor;
import org.springframework.stereotype.Repository;
import ru.itmo.paleo.dto.response.ChangeRequestResponse;
import ru.itmo.paleo.dto.response.MediaResponse;
import ru.itmo.paleo.dto.response.MovementResponse;
import ru.itmo.paleo.dto.response.RestorationRequestResponse;
import ru.itmo.paleo.dto.response.RestorationResponse;
import ru.itmo.paleo.dto.response.SpecimenResponse;

@Repository
public class CollectionReadRepository {
    private static final String OBJECT_QUERY = """
        select o.*, d.discovery_date, d.latitude, d.longitude, d.discovery_location, d.discovery_description,
          finder.full_name as discoverer, origin.name as discovery_organization, origin.id as discovery_organization_id,
          finder.id as discoverer_id, keeper.name as current_organization, keeper.id as current_organization_id,
          responsible.name as responsible_organization, responsible_user.full_name as responsible_employee
        from "PaleontologicalObject" o
        join "UserOrganization" current_membership on current_membership.id=o.current_user_organization_id
        join "Organization" keeper on keeper.id=current_membership.organization_id
        join "UserOrganization" responsibility on responsibility.id=o.responsible_user_organization_id
        join "User" responsible_user on responsible_user.id=responsibility.user_id
        join "Organization" responsible on responsible.id=responsibility.organization_id
        left join "ObjectDiscovery" d on d.object_id=o.id
        left join "UserOrganization" discovery on discovery.id=d.discovered_by_user_organization_id
        left join "User" finder on finder.id=discovery.user_id
        left join "Organization" origin on origin.id=discovery.organization_id
        """;
    private static final String VISIBLE = """
        where o.deleted_at is null and ( ? = 'ADMIN'
          or (? = 'PALEONTOLOGIST' and (finder.id=? or exists(
            select 1 from "Movement" v join "UserOrganization" dst on dst.id=v.destination_user_organization_id
            where v.object_id=o.id and dst.user_id=? and v.status in ('CREATED','IN_TRANSIT'))))
          or (? = 'MUSEUM_EMPLOYEE' and exists (select 1 from "UserOrganization" m where m.user_id=?
            and (m.organization_id in (keeper.id,responsible.id) or exists(
              select 1 from "Movement" v join "UserOrganization" dst on dst.id=v.destination_user_organization_id
              where v.object_id=o.id and dst.organization_id=m.organization_id and v.status in ('CREATED','IN_TRANSIT')))))
          or (? = 'RESTORER' and (
            exists(select 1 from "Restoration" r join "UserOrganization" m on m.id=r.restorer_user_organization_id
              where r.object_id=o.id and m.user_id=?)
            or exists(select 1 from "Movement" v join "UserOrganization" m on m.id=v.destination_user_organization_id
              where v.object_id=o.id and m.user_id=? and v.status in ('CREATED','IN_TRANSIT','RECEIVED')))))
        """;

    private final JdbcStore db;

    public CollectionReadRepository(JdbcStore db) { this.db = db; }

    private List<Object> visibility(Actor actor) {
        String role = actor.role();
        int id = actor.id();
        return new ArrayList<>(List.of(role, role, id, id, role, id, role, id, id));
    }

    public List<SpecimenResponse> findVisible(Actor actor, String query, String status,
                                              Integer organization, Integer finder, int page) {
        var args = visibility(actor);
        Collections.addAll(args, query, query, query, query, status, status,
            organization, organization, finder, finder, Math.max(0, page) * 50L);
        return db.rows(SpecimenResponse.class, OBJECT_QUERY+VISIBLE+"""
            and (?='' or strpos(lower(o.name),lower(?))>0 or strpos(lower(o.inventory_number),lower(?))>0
                or strpos(lower(coalesce(o.taxon,'')),lower(?))>0)
            and (?='' or o.status::text=?)
            and (cast(? as int) is null or keeper.id=?)
            and (cast(? as int) is null or finder.id=?)
            order by o.id desc limit 50 offset ?
            """, args.toArray());
    }

    public SpecimenResponse getVisible(Actor actor, int objectId) {
        var args = visibility(actor);
        args.add(objectId);
        return db.one(SpecimenResponse.class, OBJECT_QUERY + VISIBLE + " and o.id=?", args.toArray());
    }

    public List<MovementResponse> movements(int object) {
        return db.rows(MovementResponse.class, """
                select v.*, src.name as source, dst.name as destination, u.full_name as initiator,
                  sender.full_name as source_employee, recipient.full_name as destination_employee,
                  receiver.full_name as receiver
                from "Movement" v
                join "UserOrganization" s on s.id=v.source_user_organization_id
                join "UserOrganization" d on d.id=v.destination_user_organization_id
                join "Organization" src on src.id=s.organization_id
                join "Organization" dst on dst.id=d.organization_id
                join "UserOrganization" i on i.id=v.initiated_by_user_organization_id join "User" u on u.id=i.user_id
                join "User" sender on sender.id=s.user_id join "User" recipient on recipient.id=d.user_id
                left join "UserOrganization" rm on rm.id=v.received_by_user_organization_id
                left join "User" receiver on receiver.id=rm.user_id
                where v.object_id=? order by v.id desc
                """, object);
    }

    public List<RestorationResponse> restorations(int object) {
        return db.rows(RestorationResponse.class, """
                select r.*, u.full_name as restorer, org.name as laboratory from "Restoration" r
                join "UserOrganization" m on m.id=r.restorer_user_organization_id
                join "User" u on u.id=m.user_id join "Organization" org on org.id=m.organization_id
                where r.object_id=? order by r.id desc
                """, object);
    }

    public List<MediaResponse> media(int object) {
        return db.rows(MediaResponse.class, """
            select id,object_id,media_type::text,file_url,uploaded_at,restoration_id,original_name
            from "ObjectMedia" where object_id=? order by id desc
            """, object);
    }

    public List<RestorationRequestResponse> restorationRequests(int objectId) {
        return db.rows(RestorationRequestResponse.class, """
            select * from "RestorationRequest" where object_id=? order by id desc
            """, objectId);
    }

    public List<ChangeRequestResponse> changeRequests(int objectId) {
        return db.rows(ChangeRequestResponse.class, """
            select * from "ChangeRequest" where object_id=? order by id desc
            """, objectId);
    }
}
