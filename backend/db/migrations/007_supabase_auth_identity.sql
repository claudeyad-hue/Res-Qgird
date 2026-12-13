-- Link verified Supabase identities to existing ResQGrid rows without deleting
-- accounts or operational data. Existing password hashes remain until first
-- successful Supabase sign-in, when they are cleared for that linked account.
ALTER TABLE users ADD COLUMN IF NOT EXISTS supabase_auth_id uuid;
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS users_supabase_auth_id_uidx
  ON users(supabase_auth_id) WHERE supabase_auth_id IS NOT NULL;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_auth_credential_required;
ALTER TABLE users ADD CONSTRAINT users_auth_credential_required
  CHECK (password_hash IS NOT NULL OR supabase_auth_id IS NOT NULL) NOT VALID;
ALTER TABLE users VALIDATE CONSTRAINT users_auth_credential_required;
