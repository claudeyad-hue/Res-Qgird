INSERT INTO roles(code, description) VALUES
  ('government_authority', 'Government authority'),
  ('police', 'Police department'),
  ('fire_department', 'Fire department'),
  ('rescue_team', 'Rescue team'),
  ('volunteer', 'Volunteer')
ON CONFLICT (code) DO NOTHING;

-- Existing accounts must verify their email on next sign-in. They remain active
-- and approved, and can use the resend-verification flow to complete this step.
ALTER TABLE users
  -- Preserve access for existing accounts while requiring new accounts to verify.
  ADD COLUMN IF NOT EXISTS email_verified boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS is_approved boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS token_version integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS requested_role varchar(30) REFERENCES roles(code);

ALTER TABLE users ALTER COLUMN email_verified SET DEFAULT false;

CREATE TABLE IF NOT EXISTS auth_action_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose varchar(30) NOT NULL CHECK (purpose IN ('email_verification', 'password_reset')),
  token_hash char(64) NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_action_tokens_user_purpose_idx
  ON auth_action_tokens(user_id, purpose, expires_at DESC);
