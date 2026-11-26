# ResQGrid backend

Express API for the ResQGrid React console. The canonical backend source is `backend/src/`; root-level `src/` also contains legacy server-shaped files that are not used by the backend package scripts.

## Runtime and configuration

- Node.js 18 or newer, Express 4, Mongoose 8, MongoDB, JWT, Helmet, CORS, and express-rate-limit.
- The server loads `backend/.env` first and the repository-root `.env` for missing values.
- Production requires `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, and `FRONTEND_URL`. Startup fails if the production database is unavailable. `PORT`, `JWT_EXPIRES_IN`, `RATE_LIMIT_WINDOW_MINUTES`, and `RATE_LIMIT_MAX` have defaults.
- `REQUIRE_AUTH_FOR_INCIDENTS`, `REQUIRE_AUTH_FOR_RESOURCES`, `REQUIRE_AUTH_FOR_HOSPITALS`, and `REQUIRE_AUTH_FOR_TEAMS` can require authentication in development. Production always requires authentication for writes. `ORS_API_KEY` is optional; OSRM is the default routing provider.
- Public registration is restricted to the `viewer` role. Provision operational accounts through an authorized administrator.

MongoDB stores accounts and operational incident, team, hospital, and resource records whenever connected. When MongoDB is unavailable in development, incident, team, and resource collections start empty; only the sourced Ghaziabad hospital directory is available in process memory. Production startup requires MongoDB, production APIs return `503` when it disconnects, and they do not switch to process-memory data. Configure database backups and access controls before using operational data.

The hospital directory in `src/data/ghaziabadHospitals.js` cites an official source on each record. Only the district-administered hospital page currently supplies source-published coordinates for two records. NHA PM-JAY facilities are retained as historical official-source listings and marked for re-verification; listing does not mean the facility is open or currently accepting patients. A hospital is not mapped if its coordinates were not published by a cited source. Real-time availability remains disconnected unless a hospital administrator submits a timestamped report.

Ambulance services are described in [the ambulance module guide](../AMBULANCE_SERVICES.md). The Ghaziabad official source reports district aggregate counts for 108, 102, and ALS services. They are represented as service records with no fabricated individual location. No private or hospital-based provider data was imported without a source that could be verified.

To preview or synchronize the MongoDB hospital collection, run `npm run hospitals:sync` (dry run) or `npm run hospitals:sync -- --apply` after checking the target database. This operation replaces exact-name legacy demo hospital rows and upserts the curated Ghaziabad directory only; it does not touch incidents, teams, resources, or users.

## Install and run

```sh
npm ci
npm run dev
```

`npm start` runs the production HTTP server. `npm test` runs the backend checks, including MongoDB-backed CRUD and persistence checks. No sample operational records or demo accounts are automatically seeded.

## Routes

All endpoints are available under `/api` and `/api/v1`.

| Area | Routes |
|---|---|
| Health | `GET /health` |
| Authentication | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PATCH /auth/users/:userId/hospitals` (admin assignment) |
| Incidents | `GET/POST /incidents`, `GET/PUT/PATCH/DELETE /incidents/:id`, `PATCH /incidents/:id/status` |
| Resources | `GET/POST /resources`, `GET/PUT/PATCH/DELETE /resources/:id`, `PATCH /resources/:id/status` |
| Hospitals | `GET/POST /hospitals`, `GET/PUT/PATCH/DELETE /hospitals/:id`, `GET /hospitals/nearest`, `PATCH /hospitals/:id/availability` (assigned hospital administrator or admin) |
| Ambulances | `GET /ambulances`, `/ambulances/nearby`, `/ambulances/:id`; admin-only `POST /ambulances`, `PUT/PATCH /ambulances/:id`, `PATCH /ambulances/:id/verification`, `DELETE /ambulances/:id` |
| Teams | `GET/POST /teams`, `GET/PUT/PATCH/DELETE /teams/:id`, `PATCH /teams/:id/status` |
| Dashboard | `GET /dashboard/summary` |
| Routing | `POST /routes/incident`, `POST /routes/hospital` |

Zone records are not connected; there is no `/api/zones` route.

## Frontend connection

Set the Vite build variable `VITE_API_BASE_URL` to the backend origin, for example `http://localhost:5000`. Origins ending in `/api` or `/api/v1` are also accepted. The frontend sends bearer tokens for authenticated writes.

## Deployment

- **Railway:** Deploy from this repository with root directory set to `/backend`. Railway uses `backend/railway.json` (or `backend/nixpacks.toml` / `backend/Procfile`), installs with `npm ci`, and starts with `npm start`. The healthcheck path is `/api/v1/health`. The server automatically binds to `0.0.0.0` and Railway's injected `PORT`.
- **Frontend (Vercel):** The frontend React/Vite application is deployed to Vercel using root `vercel.json`. Set `VITE_API_BASE_URL` to the public Railway backend URL (e.g. `https://resquard-api.up.railway.app`).

For Railway, connect your MongoDB Atlas database and set the following service variables:
- `NODE_ENV=production`
- `MONGODB_URI=<your-mongodb-atlas-connection-string>`
- `JWT_SECRET=<strong-random-secret>`
- `FRONTEND_URL=https://<your-vercel-domain>.vercel.app` (comma-separated origins supported)

Railway automatically injects `PORT`; do not hardcode it. `JWT_EXPIRES_IN` defaults to `7d`. Never put backend secrets into Vite `VITE_*` variables.
