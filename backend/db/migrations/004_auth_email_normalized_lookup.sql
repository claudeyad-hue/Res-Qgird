-- Keep normalized email lookups efficient without rewriting or deleting existing users.
CREATE INDEX IF NOT EXISTS users_email_normalized_lookup_idx
  ON users (lower(btrim(email)));

-- Repair deployments where the ambulance assignment migration was skipped or
-- incorrectly recorded as applied. All operations are safe to run repeatedly.
ALTER TABLE ambulances
  ADD COLUMN IF NOT EXISTS assigned_incident_id uuid
  REFERENCES incidents(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS ambulances_assigned_incident_idx
  ON ambulances(assigned_incident_id);
