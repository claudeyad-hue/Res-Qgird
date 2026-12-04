# ResQGrid API

Canonical Express 4 backend for the React console. Operational data is stored in PostgreSQL. Coordinates are stored as latitude and longitude; proximity searches use PostgreSQL great-circle distance calculations. The frontend continues to call the `/api` route alias.

## Local configuration

Use Node.js 20 or newer. Copy the variable names from the repository `.env.example` into `backend/.env` (or the repository `.env`). Set a private `DATABASE_URL`, a strong `JWT_SECRET`, and `FRONTEND_URL`. `DB_POOL_MAX` controls the `pg` pool size (default 10); `DB_SSL=true` enables TLS and `DB_SSL_CA` accepts a trusted CA certificate when the provider requires one. Never put database credentials in a `VITE_*` variable.

```sh
npm ci
npm run db:migrate
npm run dev
```

`db:migrate` applies ordered SQL migrations from `backend/db/migrations` and records them in `schema_migrations`. The database role used for migrations needs permission to create application tables. Run the API with a restricted role that has only the required table CRUD and sequence permissions. `npm run db:check` reports connection, migration and table status. `npm test` runs PostgreSQL, SQL and HTTP checks and requires a migrated database in `DATABASE_URL`.

The API does not use in-memory fallback storage. In development without PostgreSQL, the server starts so the health endpoint can report not-ready; database-backed requests return an error. Production startup requires `DATABASE_URL` and `JWT_SECRET`.

Registration, verification, and password reset email delivery support `EMAIL_PROVIDER=mailjet` with `MAILJET_API_KEY`, `MAILJET_API_SECRET`, and a validated `MAILJET_FROM` sender; `EMAIL_PROVIDER=resend` with `RESEND_API_KEY` and `RESEND_FROM`; or `EMAIL_PROVIDER=smtp` with `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_REQUIRE_TLS`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`. On Railway, prefer the HTTPS Mailjet or Resend API. If using Gmail SMTP, use a Google App Password (with 2-Step Verification enabled), port 587, `SMTP_SECURE=false`, and `SMTP_REQUIRE_TLS=true`; a normal Gmail account password will be rejected by Google. `EMAIL_VERIFICATION_URL` and `PASSWORD_RESET_URL` can override the frontend action URLs; they default to `/verify-email` and `/reset-password` on the first `FRONTEND_URL` origin. Email credentials must only be configured in the hosting provider's secret settings and must never be committed.

## Data model

The migration creates `roles`, `users`, `incidents`, `emergency_sos_requests`, `teams`, `team_members`, `hospitals`, `hospital_availability`, `hospital_specialties`, `hospital_source_urls`, `resources`, `resource_allocations`, `incident_updates`, `ambulances`, `ambulance_facilities`, and `user_hospital_assignments`. Foreign keys preserve relationships; allocations are retained if a resource is deleted (the delete is restricted). Coordinates are stored as longitude/latitude and indexed for location search; nearby searches calculate great-circle distance in PostgreSQL.

## API

Every endpoint is available under `/api` and `/api/v1`.

| Area | Routes |
| --- | --- |
| Health | `GET /health` |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/verify-email`, `POST /auth/resend-verification`, `POST /auth/password-reset/request`, `POST /auth/password-reset/confirm`, `GET /auth/me`, admin `GET /auth/users/pending` and `PATCH /auth/users/:userId/review`, `PATCH /auth/users/:userId/hospitals` |
| Incidents | `GET/POST /incidents`, `GET/PUT/PATCH/DELETE /incidents/:id`, `PATCH /incidents/:id/status`, `GET /incidents/:id/history`, `GET /incidents/nearby?latitude=&longitude=&radiusKm=` |
| SOS | `POST /sos`, authenticated `GET /sos`, `GET /sos/:id`, `PATCH /sos/:id/status`, `GET /sos/nearby?latitude=&longitude=&radiusMeters=` |
| Hospitals | `GET/POST /hospitals`, `GET /hospitals/:id`, `GET /hospitals/nearest`, `GET /hospitals/nearby`, `PUT/PATCH/DELETE /hospitals/:id`, `PATCH /hospitals/:id/availability` |
| Teams | `GET/POST /teams`, `GET /teams/:id`, `GET /teams/nearby`, `PUT/PATCH/DELETE /teams/:id`, `PATCH /teams/:id/status` |
| Resources | `GET/POST /resources`, `GET/PUT/PATCH/DELETE /resources/:id`, `PATCH /resources/:id/status`, `POST /resources/:id/allocations` |
| Ambulances | `GET /ambulances`, `GET /ambulances/nearby`, `GET /ambulances/:id`; admin-only write routes |
| Dashboard and routing | `GET /dashboard/summary`, `POST /routes/incident`, `POST /routes/hospital` |

Writes are parameterized. New registrations remain unverified and pending approval, and can only receive a requested category; an administrator must approve and assign the operational role. Email verification and password-reset tokens are hashed, one-use, and expire. Migration `003_auth_verification.sql` preserves existing accounts as verified while defaulting new accounts to unverified. Writes to incidents, resources, hospitals, and teams retain the existing environment-based development policy and require authorization in production. Hospital availability is restricted to assigned hospital administrators and global medical/government authority accounts.

## Deployment

- **Railway API:** use `/backend` as the service root and select `/backend/railway.json` as the config file. Set `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, and `FRONTEND_URL`. Keep the database URL private. Railway provides its internal PostgreSQL URL as a Railway variable reference; the API does not need a public database endpoint.
- **Free Render API option:** deploy the root `render.yaml` Blueprint. It runs only the existing API (no migrations) and keeps PostgreSQL on Railway. Set its `DATABASE_URL` to Railway's public/external TCP connection URL (Railway's private `*.railway.internal` hostname cannot be reached from Render), preserve the existing `JWT_SECRET`, and supply validated Mailjet sender settings. After Render creates a URL, set Vercel's `VITE_API_BASE_URL` to that origin and redeploy the frontend. Free Render services sleep when idle, and their first request can be slow.
- **Vercel frontend:** set `VITE_API_BASE_URL` to the public backend origin. Only the API URL is public.

## Existing MongoDB data

The backend no longer connects to MongoDB, and no MongoDB database or Railway service is deleted by this code change. Existing MongoDB records are not automatically copied. Before using PostgreSQL for live operations, export and migrate the records you need, verify row counts and relationships, and back up both stores. No connection credentials or data export were available in this workspace to run that data transfer.
