# ResQGrid API

Canonical Express 4 backend for the React console. Operational data is stored in PostgreSQL. Coordinates are stored as latitude and longitude; proximity searches use PostgreSQL great-circle distance calculations. The frontend continues to call the `/api` route alias.

## Local configuration

Use Node.js 20 or newer. Configure private `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `FRONTEND_URL`. `DB_POOL_MAX` controls the `pg` pool size (default 10); `DB_SSL=true` enables TLS. Never put database credentials in a `VITE_*` variable.

```sh
npm ci
npm run db:migrate
npm run dev
```

`db:migrate` applies ordered SQL migrations from `backend/db/migrations` and records them in `schema_migrations`. The database role used for migrations needs permission to create application tables. Run the API with a restricted role that has only the required table CRUD and sequence permissions. `npm run db:check` reports connection, migration and table status. `npm test` runs PostgreSQL, SQL and HTTP checks and requires a migrated database in `DATABASE_URL`.

The API does not use in-memory fallback storage. In development without PostgreSQL, the server starts so the health endpoint can report not-ready; database-backed requests return an error. Production startup requires `DATABASE_URL`; protected routes also require the Supabase URL and publishable key to verify access tokens server-side.

Supabase sends signup verification and password reset emails. Configure its production SMTP sender and URL allowlist in the dedicated ResQGrid Supabase project. New accounts receive the least-privileged viewer role; administrator approval remains required for elevated operational roles.

## Data model

The migration creates `roles`, `users`, `incidents`, `emergency_sos_requests`, `teams`, `team_members`, `hospitals`, `hospital_availability`, `hospital_specialties`, `hospital_source_urls`, `resources`, `resource_allocations`, `incident_updates`, `ambulances`, `ambulance_facilities`, and `user_hospital_assignments`. Foreign keys preserve relationships; allocations are retained if a resource is deleted (the delete is restricted). Coordinates are stored as longitude/latitude and indexed for location search; nearby searches calculate great-circle distance in PostgreSQL.

## API

Every endpoint is available under `/api` and `/api/v1`.

| Area | Routes |
| --- | --- |
| Health | `GET /health` |
| Auth | `POST /auth/session` (Supabase bearer required), admin `GET /auth/users/pending` and `PATCH /auth/users/:userId/review`, `PATCH /auth/users/:userId/hospitals` |
| Incidents | `GET/POST /incidents`, `GET/PUT/PATCH/DELETE /incidents/:id`, `PATCH /incidents/:id/status`, `GET /incidents/:id/history`, `GET /incidents/nearby?latitude=&longitude=&radiusKm=` |
| SOS | `POST /sos`, authenticated `GET /sos`, `GET /sos/:id`, `PATCH /sos/:id/status`, `GET /sos/nearby?latitude=&longitude=&radiusMeters=` |
| Hospitals | `GET/POST /hospitals`, `GET /hospitals/:id`, `GET /hospitals/nearest`, `GET /hospitals/nearby`, `PUT/PATCH/DELETE /hospitals/:id`, `PATCH /hospitals/:id/availability` |
| Teams | `GET/POST /teams`, `GET /teams/:id`, `GET /teams/nearby`, `PUT/PATCH/DELETE /teams/:id`, `PATCH /teams/:id/status` |
| Resources | `GET/POST /resources`, `GET/PUT/PATCH/DELETE /resources/:id`, `PATCH /resources/:id/status`, `POST /resources/:id/allocations` |
| Ambulances | `GET /ambulances`, `GET /ambulances/nearby`, `GET /ambulances/:id`; admin-only write routes |
| Dashboard and routing | `GET /dashboard/summary`, `POST /routes/incident`, `POST /routes/hospital` |

Writes are parameterized. Supabase verifies email and credentials; every protected API request validates the Supabase access token server-side and resolves the identity to the existing PostgreSQL user record. Existing local roles, approvals, organization data, and operational records remain authoritative. Writes to incidents, resources, hospitals, and teams retain existing authorization policies.

## Deployment

- **Railway API:** use `/backend` as the service root and select `/backend/railway.json` as the config file. Set `NODE_ENV=production`, `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `FRONTEND_URL`.
- **Free Render API option:** deploy the root `render.yaml` Blueprint. It runs only the existing API (no migrations) and keeps PostgreSQL on Railway. Set its `DATABASE_URL` to Railway's public/external TCP connection URL (Railway's private `*.railway.internal` hostname cannot be reached from Render), preserve the existing `JWT_SECRET`, and supply validated Mailjet sender settings. After Render creates a URL, set Vercel's `VITE_API_BASE_URL` to that origin and redeploy the frontend. Free Render services sleep when idle, and their first request can be slow.
- **Vercel frontend:** set `VITE_API_BASE_URL` to the public backend origin. Only the API URL is public.

## Existing MongoDB data

The backend no longer connects to MongoDB, and no MongoDB database or Railway service is deleted by this code change. Existing MongoDB records are not automatically copied. Before using PostgreSQL for live operations, export and migrate the records you need, verify row counts and relationships, and back up both stores. No connection credentials or data export were available in this workspace to run that data transfer.
