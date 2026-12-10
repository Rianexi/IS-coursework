package ru.itmo.paleo.repository;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Repository;

@Repository
public class AuthTokenRepository {
    private final JdbcStore db;

    public AuthTokenRepository(JdbcStore db) { this.db = db; }

    public void createFamily(UUID id, int user, long version, Instant expiresAt) {
        db.write("insert into \"AuthTokenFamily\"(id,user_id,auth_version,expires_at) values(?,?,?,?)",
            id, user, version, OffsetDateTime.ofInstant(expiresAt, java.time.ZoneOffset.UTC));
    }

    public void insertRefresh(String hash, UUID family) {
        db.write("insert into \"AuthRefreshToken\"(token_hash,family_id) values(?,?)", hash, family);
    }

    public List<RefreshState> lockRefresh(String hash) {
        return db.rows(RefreshState.class, """
            select f.id as family_id,f.user_id,f.auth_version,f.expires_at,f.revoked_at,t.consumed_at
            from "AuthRefreshToken" t join "AuthTokenFamily" f on f.id=t.family_id
            where t.token_hash=? for update of f,t
            """, hash);
    }

    public void consume(String hash) {
        db.write("update \"AuthRefreshToken\" set consumed_at=now() where token_hash=?", hash);
    }

    public void revoke(UUID family) {
        db.write("update \"AuthTokenFamily\" set revoked_at=coalesce(revoked_at,now()) where id=?", family);
    }

    public boolean active(UUID family, int user, long version) {
        return db.number("""
            select count(*)::int from "AuthTokenFamily" f join "User" u on u.id=f.user_id
            where f.id=? and f.user_id=? and f.auth_version=? and u.auth_version=f.auth_version
              and u.active and f.revoked_at is null and f.expires_at>now()
            """, family, user, version) == 1;
    }

    public void removeExpired() {
        db.write("delete from \"AuthTokenFamily\" where expires_at < now() - interval '1 day'");
    }

    public record RefreshState(UUID familyId, int userId, long authVersion, OffsetDateTime expiresAt,
                               OffsetDateTime revokedAt, OffsetDateTime consumedAt) {}
}
