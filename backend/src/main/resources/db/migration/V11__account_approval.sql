-- V11: people who make their own account wait until an administrator approves it.
-- Every account that exists today becomes approved, so nobody loses access.

ALTER TABLE users ADD COLUMN approved BOOLEAN NOT NULL DEFAULT TRUE;

-- The administrator's list of waiting accounts is always short.
CREATE INDEX idx_users_waiting ON users (id) WHERE NOT approved;
