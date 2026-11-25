package ru.itmo.paleo.repository;

import java.util.List;
import org.springframework.stereotype.Repository;
import ru.itmo.paleo.dto.response.AuditEntryResponse;

@Repository
public class AuditRepository {

    private final JdbcStore db;

    public AuditRepository(JdbcStore db) { this.db = db; }

    public List<AuditEntryResponse> entries(Integer object) {
        String filter=object==null?"":"""
            where (l.entity_type='PaleontologicalObject' and l.entity_id=?)
            or (l.after_data->>'object_id')=cast(? as text)
            """;
        return db.rows(AuditEntryResponse.class, """
            select l.id,l.user_id,l.action,l.entity_type,l.entity_id,l.created_at,u.full_name,
              l.before_data::text, l.after_data::text
            from "AuditLog" l left join "User" u on u.id=l.user_id
            """+filter+" order by l.id desc limit 250", object==null?new Object[]{}:new Object[]{object,object});
    }

}
