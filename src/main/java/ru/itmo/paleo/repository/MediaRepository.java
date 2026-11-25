package ru.itmo.paleo.repository;

import org.springframework.stereotype.Repository;
import ru.itmo.paleo.dto.response.AttachmentResponse;

@Repository
public class MediaRepository {

    private final JdbcStore db;

    public MediaRepository(JdbcStore db) { this.db = db; }

    public int insertLink(int object, String type, String link, Integer restoration) {
        return db.write("""
            insert into "ObjectMedia"(object_id,media_type,file_url,restoration_id) values(?,cast(? as media_type),?,?)
            """, object, type, link, restoration);
    }

    public int insertAttachment(int object, String type, Integer restoration, String filename, String mime, byte[] data) {
        return db.write("""
            insert into "ObjectMedia"(object_id,media_type,file_url,restoration_id,original_name,content_type,content)
            values(?,cast(? as media_type),'',?,?,?,?)
            """, object, type, restoration, filename, mime, data);
    }

    public AttachmentResponse getAttachment(int file, int object) {
        return db.one(AttachmentResponse.class, """
            select original_name as name,content_type,content from "ObjectMedia" where id=? and object_id=? and content is not null
            """, file, object);
    }

}
