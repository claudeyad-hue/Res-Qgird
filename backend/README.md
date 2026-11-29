# ResQGrid API

Canonical Express 4 backend for the React console. Operational data is stored in PostgreSQL. Spatial columns use PostGIS `geography(Point,4326)` with GiST indexes. The frontend continues to call the `/api` route alias.

## Local configuration

Use Node.js 20 or newer. Copy the variable names from the repository `.env.example` into `backend/.env` (or the repository `.env`). Set a private `DATABASE_URL`, a strong `JWT_SECRET`, and `FRONTEND_URL`. `DB_POOL_MAX` controls the `pg` pool size (default 10); `DB_SSL=true` enables TLS and `DB_SSL_CA` accepts a trusted CA certificate when the provider requires one. Never put database credentials in a `VITE_*` variable.

```sh
npm ci
npm run db:migrate
npm run dev
```

`db:migrate` applies ordered SQL migrations from `backend/db/migrations` and records them in `schema_migrations`. The database role used for migrations needs permission to create PostGIS and application tables. Run the API with a restricted role that has only the required table CRUD and sequence permissions. `npm run db:check` reports connection, PostGIS, migration and table status. `npm test` runs PostgreSQL, PostGIS, SQL and HTTP checks and requires a migrated database in `DATABASE_URL`.

The API does not use in-memory fallback storage. In development without PostgreSQL, the server starts so the health endpoint can report not-ready; database-backed requests return an error. Production startup requires `DATABASE_URL` and `JWT_SECRET`.

## Data model

The migration creates `roles`, `users`, `incidents`, `emergency_sos_requests`, `teams`, `team_members`, `hospitals`, `hospital_availability`, `hospital_specialties`, `hospital_source_urls`, `resources`, `resource_allocations`, `incident_updates`, `ambulances`, `ambulance_facilities`, and `user_hospital_assignments`. Foreign keys preserve relationships; allocations are retained if a resource is deleted (the delete is restricted). Coordinates are stored as longitude/latitude plus PostGIS geography for API compatibility and indexed location search.

## API

Every endpoint is available under `/api` and `/api/v1`.

| Area | Routes |
| --- | --- |
| Health | `GET /health` |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PATCH /auth/users/:userId/hospitals` |
| Incidents | `GET/POST /incidents`, `GET/PUT/PATCH/DELETE /incidents/:id`, `PATCH /incidents/:id/status`, `GET /incidents/:id/history`, `GET /incidents/nearby?latitude=&longitude=&radiusKm=` |
| SOS | `POST /sos`, authenticated `GET /sos`, `GET /sos/:id`, `PATCH /sos/:id/status`, `GET /sos/nearby?latitude=&longitude=&radiusMeters=` |
| Hospitals | `GET/POST /hospitals`, `GET /hospitals/:id`, `GET /hospitals/nearest`, `GET /hospitals/nearby`, `PUT/PATCH/DELETE /hospitals/:id`, `PATCH /hospitals/:id/availability` |
| Teams | `GET/POST /teams`, `GET /teams/:id`, `GET /teams/nearby`, `PUT/PATCH/DELETE /teams/:id`, `PATCH /teams/:id/status` |
| Resources | `GET/POST /resources`, `GET/PUT/PATCH/DELETE /resources/:id`, `PATCH /resources/:id/status`, `POST /resources/:id/allocations` |
| Ambulances | `GET /ambulances`, `GET /ambulances/nearby`, `GET /ambulances/:id`; admin-only write routes |
| Dashboard and routing | `GET /dashboard/summary`, `POST /routes/incident`, `POST /routes/hospital` |

Writes are parameterized. Public registration always assigns `viewer`; elevated roles are assigned by an administrator. Writes to incidents, resources, hospitals, and teams retain the existing environment-based development policy and require authorization in production. Hospital availability is restricted to assigned hospital administrators or admins.

## Deployment

- **Railway API:** use `/backend` as the service root (or the root Railway config), set `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, and `FRONTEND_URL`. Keep the database URL private. Railway provides its internal PostgreSQL URL as a Railway variable reference; the API does not need a public database endpoint.
- **PostGIS database:** ensure the PostgreSQL image/plan includes the PostGIS extension before running migrations. Railway's default PostgreSQL offering and PostGIS templates have different extension availability; see [Railway PostgreSQL](https://docs.railway.com/databases/postgresql) and its [database extension guidance](https://docs.railway.com/databases/database-view). The migration runs `CREATE EXTENSION postgis`; it will fail clearly if the server image lacks the extension or the migration role cannot create it.
- **Vercel frontend:** set `VITE_API_BASE_URL` to the public backend origin. Only the API URL is public.

## Existing MongoDB data

The backend no longer connects to MongoDB, and no MongoDB database or Railway service is deleted by this code change. Existing MongoDB records are not automatically copied. Before using PostgreSQL for live operations, export and migrate the records you need, verify row counts and relationships, and back up both stores. No connection credentials or data export were available in this workspace to run that data transfer.
