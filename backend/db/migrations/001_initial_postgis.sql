CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE IF NOT EXISTS roles (code varchar(30) PRIMARY KEY, description varchar(120) NOT NULL);
INSERT INTO roles(code,description) VALUES
  ('admin','System administrator'),('operator','Incident and resource operator'),('responder','Rescue team member'),
  ('medical','Medical operations'),('hospital_admin','Assigned hospital administrator'),('viewer','Read-only user')
ON CONFLICT(code) DO NOTHING;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name varchar(100) NOT NULL,
  email varchar(255) NOT NULL UNIQUE, password_hash text NOT NULL,
  role varchar(30) NOT NULL DEFAULT 'viewer' REFERENCES roles(code), phone varchar(50) NOT NULL DEFAULT '',
  organization varchar(200) NOT NULL DEFAULT 'Disaster Management Authority',
  is_active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS hospitals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), hospital_code varchar(100) NOT NULL UNIQUE,
  name varchar(180) NOT NULL, category varchar(100) NOT NULL DEFAULT 'Hospital', ownership varchar(50) NOT NULL DEFAULT 'not-published',
  address varchar(500), latitude double precision, longitude double precision, location geography(Point,4326),
  contact varchar(100), emergency_service_listed boolean, total_beds integer, available_beds integer,
  total_icu_beds integer, available_icu_beds integer, ambulances_count integer,
  emergency_status varchar(50) NOT NULL DEFAULT 'unknown', verification_status varchar(50) NOT NULL DEFAULT 'unverified', source_url varchar(1000),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90), CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
);
CREATE TABLE IF NOT EXISTS hospital_specialties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), hospital_id uuid NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE, specialty varchar(200) NOT NULL
);
CREATE TABLE IF NOT EXISTS hospital_source_urls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), hospital_id uuid NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE, url varchar(1000) NOT NULL
);
CREATE TABLE IF NOT EXISTS hospital_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), hospital_id uuid NOT NULL UNIQUE REFERENCES hospitals(id) ON DELETE CASCADE,
  beds integer, icu_beds integer, oxygen integer, ambulances integer, emergency_status varchar(50),
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid REFERENCES users(id) ON DELETE SET NULL, source varchar(300),
  CHECK (beds IS NULL OR beds >= 0), CHECK (icu_beds IS NULL OR icu_beds >= 0)
);
CREATE TABLE IF NOT EXISTS teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), team_code varchar(50) NOT NULL UNIQUE, name varchar(100) NOT NULL,
  type varchar(100) NOT NULL, address varchar(500) NOT NULL DEFAULT '', latitude double precision, longitude double precision,
  location geography(Point,4326), availability varchar(30) NOT NULL DEFAULT 'available', current_incident_id uuid,
  current_incident_code varchar(50), contact varchar(100) NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  name varchar(100) NOT NULL, role varchar(100) NOT NULL DEFAULT 'Field Specialist', phone varchar(50) NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), incident_code varchar(50) NOT NULL UNIQUE, title varchar(200) NOT NULL,
  description text NOT NULL, type varchar(100) NOT NULL, severity varchar(20) NOT NULL DEFAULT 'medium', status varchar(30) NOT NULL DEFAULT 'reported',
  address varchar(500) NOT NULL, latitude double precision NOT NULL, longitude double precision NOT NULL, location geography(Point,4326) NOT NULL,
  reported_by varchar(200) NOT NULL DEFAULT 'Public / Field Report', reported_by_id uuid REFERENCES users(id) ON DELETE SET NULL,
  assigned_team_id uuid REFERENCES teams(id) ON DELETE SET NULL, assigned_team_name varchar(100), affected_people integer NOT NULL DEFAULT 0,
  priority integer NOT NULL DEFAULT 3, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (latitude BETWEEN -90 AND 90), CHECK (longitude BETWEEN -180 AND 180), CHECK (affected_people >= 0)
);
ALTER TABLE teams DROP CONSTRAINT IF EXISTS teams_current_incident_id_fkey;
ALTER TABLE teams ADD CONSTRAINT teams_current_incident_id_fkey FOREIGN KEY (current_incident_id) REFERENCES incidents(id) ON DELETE SET NULL;
CREATE TABLE IF NOT EXISTS incident_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), incident_id uuid NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  message text NOT NULL, updated_by uuid REFERENCES users(id) ON DELETE SET NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS emergency_sos_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), request_code varchar(50) NOT NULL UNIQUE, user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  contact_name varchar(150) NOT NULL, contact_phone varchar(50) NOT NULL, description text NOT NULL DEFAULT '', status varchar(30) NOT NULL DEFAULT 'open',
  latitude double precision NOT NULL, longitude double precision NOT NULL, location geography(Point,4326) NOT NULL,
  incident_id uuid REFERENCES incidents(id) ON DELETE SET NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (latitude BETWEEN -90 AND 90), CHECK (longitude BETWEEN -180 AND 180)
);
CREATE TABLE IF NOT EXISTS resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), resource_code varchar(50) NOT NULL UNIQUE, name varchar(120) NOT NULL, type varchar(100) NOT NULL,
  quantity double precision NOT NULL, available_quantity double precision NOT NULL, unit varchar(50) NOT NULL DEFAULT 'units', address varchar(500) NOT NULL DEFAULT '',
  latitude double precision, longitude double precision, location geography(Point,4326), status varchar(30) NOT NULL DEFAULT 'available',
  assigned_incident_id uuid REFERENCES incidents(id) ON DELETE SET NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (quantity >= 0), CHECK (available_quantity >= 0 AND available_quantity <= quantity)
);
CREATE TABLE IF NOT EXISTS resource_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), resource_id uuid NOT NULL REFERENCES resources(id) ON DELETE RESTRICT,
  incident_id uuid REFERENCES incidents(id) ON DELETE SET NULL, amount double precision NOT NULL CHECK (amount > 0),
  unit varchar(50) NOT NULL DEFAULT 'units', destination varchar(200) NOT NULL, priority varchar(20) NOT NULL DEFAULT 'medium',
  allocated_at timestamptz NOT NULL DEFAULT now(), allocated_by uuid REFERENCES users(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS ambulances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), record_code varchar(80) NOT NULL UNIQUE, identity_key varchar(400) UNIQUE,
  name varchar(180) NOT NULL, provider_name varchar(180) NOT NULL, ownership varchar(30) NOT NULL DEFAULT 'unknown',
  category varchar(50) NOT NULL, service_type varchar(100) NOT NULL, contact_number varchar(40), alternate_contact varchar(40), address varchar(300),
  city varchar(100) NOT NULL DEFAULT 'Ghaziabad', district varchar(100) NOT NULL DEFAULT 'Ghaziabad', state varchar(100) NOT NULL DEFAULT 'Uttar Pradesh',
  latitude double precision, longitude double precision, location geography(Point,4326), vehicle_type varchar(100), operating_hours varchar(120),
  availability_status varchar(30) NOT NULL DEFAULT 'unknown', verification_status varchar(30) NOT NULL DEFAULT 'unverified', source_url varchar(1000) NOT NULL,
  scope varchar(30) NOT NULL DEFAULT 'provider-location', published_fleet_count integer, source_published_at timestamptz, last_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ambulance_facilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ambulance_id uuid NOT NULL REFERENCES ambulances(id) ON DELETE CASCADE, facility varchar(200) NOT NULL
);
CREATE TABLE IF NOT EXISTS user_hospital_assignments (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, hospital_id uuid NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, hospital_id)
);
CREATE INDEX IF NOT EXISTS hospitals_location_gix ON hospitals USING gist(location);
CREATE INDEX IF NOT EXISTS teams_location_gix ON teams USING gist(location);
CREATE INDEX IF NOT EXISTS incidents_location_gix ON incidents USING gist(location);
CREATE INDEX IF NOT EXISTS emergency_sos_location_gix ON emergency_sos_requests USING gist(location);
CREATE INDEX IF NOT EXISTS resources_location_gix ON resources USING gist(location);
CREATE INDEX IF NOT EXISTS ambulances_location_gix ON ambulances USING gist(location);
CREATE INDEX IF NOT EXISTS incidents_created_at_idx ON incidents(created_at DESC);
CREATE INDEX IF NOT EXISTS incident_updates_incident_created_idx ON incident_updates(incident_id, created_at DESC);
CREATE INDEX IF NOT EXISTS resource_allocations_resource_idx ON resource_allocations(resource_id, allocated_at DESC);
CREATE INDEX IF NOT EXISTS sos_created_at_idx ON emergency_sos_requests(created_at DESC);
