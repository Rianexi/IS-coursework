CREATE TABLE "AuthTokenFamily" (
    id UUID PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
    auth_version BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ
);
CREATE INDEX auth_family_user ON "AuthTokenFamily"(user_id);
CREATE INDEX auth_family_expiry ON "AuthTokenFamily"(expires_at);

CREATE TABLE "AuthRefreshToken" (
    token_hash CHAR(64) PRIMARY KEY,
    family_id UUID NOT NULL REFERENCES "AuthTokenFamily"(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    consumed_at TIMESTAMPTZ
);
CREATE INDEX auth_refresh_family ON "AuthRefreshToken"(family_id);

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='paleo_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON "AuthTokenFamily", "AuthRefreshToken" TO paleo_app;
    END IF;
END $$;
