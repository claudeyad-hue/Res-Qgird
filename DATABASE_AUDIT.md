# ResQGrid database audit

**Audit date:** 2026-12-03. Read-only source review and public health/API GET checks only. No database connection from this workspace, schema query, migration, or write was performed.

## Finding

The implemented persistence target is PostgreSQL using Node `pg` and a `DATABASE_URL`. Production health reports a successful PostgreSQL connection. However, operational data queries are currently failing: incidents, hospitals, resources, teams, ambulances, and dashboard summary GETs each returned HTTP 500. The health handler checks only `SELECT 1`, so it does not verify application tables or migration state. The exact root cause and actual production schema remain unverified.

## Database technology check

| Technology | Evidence in inspected repository | Conclusion |
| --- | --- | --- |
| PostgreSQL | `backend/src/config/database.js` uses `pg.Pool`; `DATABASE_URL` config; SQL migrations and repositories | Intended and production health says connected |
| PostGIS | Migration filename `001_initial_postgis.sql` and documentation mention it, but migration SQL has no `CREATE EXTENSION postgis`, `geography`, `geometry`, or GiST index | Not implemented in inspected migration; docs/config naming overstate support |
| MongoDB | No Mongo driver/model/connection found in active `backend/src`; docs say old Mongo data is not copied | Not active in this source; legacy live data cannot be ruled in/out |
| Supabase / Firebase / MySQL / SQLite | No corresponding active client/connection/config found | No evidence of use |
| Browser storage | Theme and notifications in `localStorage`; auth token in `sessionStorage`; operational arrays held in React state/memory | Preferences/session only; not operational database persistence |

## Connection and migration implementation

- `backend/src/config/env.js` reads `DATABASE_URL`, `DB_POOL_MAX`, `DB_SSL`, optional CA settings, JWT settings, and frontend origin. It requires `DATABASE_URL` and `JWT_SECRET` in production.
- `backend/src/config/database.js` constructs a lazy PostgreSQL pool, exposes parameterized `query`, `connectDatabase`, connectivity probe, and transaction helper.
- `backend/scripts/migrate.js` creates `schema_migrations`, applies ordered `.sql` files in transactions, and records applied filenames.
- Root and backend Railway configuration invoke `db:migrate` as a pre-deploy command. This is configuration intent, not proof that the most recent live migration ran successfully.
- `backend/scripts/databaseStatus.js` can report applied migrations and table count if run with valid production DB credentials; it was not run.

## Tables declared in `backend/db/migrations/001_initial_postgis.sql`

The migration declares: `roles`, `users`, `hospitals`, `hospital_specialties`, `hospital_source_urls`, `hospital_availability`, `teams`, `team_members`, `incidents`, `incident_updates`, `emergency_sos_requests`, `resources`, `resource_allocations`, `ambulances`, `ambulance_facilities`, and `user_hospital_assignments`. The migration runner also creates `schema_migrations`.

Important relationships include:

- Users reference roles; hospital assignments join users and hospitals.
- Hospital specialties, source URLs, and availability reference hospitals.
- Team members reference teams; teams optionally reference current incidents.
- Incidents optionally reference users and teams; incident updates reference incidents and optionally users.
- SOS records optionally reference users and incidents.
- Resources optionally reference incidents; allocations reference resources and optionally incidents/users.
- Ambulance facilities reference ambulance records.

Coordinate columns are ordinary numeric latitude/longitude. SQL declares coordinate B-tree indexes; the inspected migration does not create spatial geography columns or GiST indexes. Proximity implementation should therefore be checked against the repository’s great-circle SQL helpers rather than described as PostGIS.

## Data and seeds

- Frontend hospital fallback is `INITIAL_HOSPITALS` from static `src/data/ghaziabadHospitals.js`.
- Backend has curated hospital and ambulance source datasets plus sync scripts. The README says directories are not seeded automatically; sync scripts support review and explicit apply.
- No migration inserts sample operational incidents, teams, or resources. No automated seed was run or verified.
- The live database’s actual rows, table count, applied migration names, and any prior imported data could not be inspected. The health response exposes only connection status and database type.

## Persistence classification

The codebase is designed as a **mixture**: PostgreSQL for operational API records; bundled static hospital/source directory data as fallback/demo content; empty local zones; React in-memory caches/state; browser storage only for preferences and the current auth token. It is not a localStorage operational database.

## Verified live checks

- Railway `/api/v1/health`: HTTP 200; reports PostgreSQL connected/ready.
- `/api/incidents`, `/api/hospitals`, `/api/resources`, `/api/teams`, `/api/ambulances`, `/api/dashboard/summary`: HTTP 500 with generic error.
- Therefore database network connectivity is verified, but usable schema/read CRUD is not. Since the health check does not test schema, it cannot establish that migration tables exist.

## Required follow-up

1. Review Railway deployment and migration logs to find why repositories fail.
2. With authorized read-only DB access, inspect `schema_migrations`, `information_schema.tables`, and relevant table counts. Do not print connection strings or user secrets.
3. Compare production schema to the migration and source repository; take a backup before any future schema repair.
4. Correct PostGIS claims or add the required extension/spatial schema only if the project actually requires it and the owner approves a later change. No such change was made during this audit.
