ALTER TABLE ambulances
  ADD COLUMN IF NOT EXISTS assigned_incident_id uuid
  REFERENCES incidents(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS ambulances_assigned_incident_idx
  ON ambulances(assigned_incident_id);
