# ResQGrid — Unified Disaster Management Console

ResQGrid is a React/Vite emergency response console with an Express API and PostgreSQL/PostGIS persistence for operational records.

## Current architecture

- **Frontend:** React 19, Vite 6, React Router, and React Leaflet. The app entry is `src/main.jsx` and routes/pages live under `src/`.
- **Backend:** Express 4 under `backend/src/`, with API routes mounted at `/api` and `/api/v1`.
- **Authentication:** Login is checked by the backend. Public registration can create viewer accounts only; elevated accounts must be provisioned by an administrator.
- **Database:** The active backend uses PostgreSQL via `pg`, with PostGIS `geography(Point,4326)` columns and GiST indexes for location queries. It has no in-memory data fallback.
- **Operational data:** Users/roles, incidents and history, SOS requests, teams, hospitals and bed availability, resources and allocations, and ambulance service listings are persisted in PostgreSQL.
- **Ambulance services:** Published fleet totals are aggregates, not individual vehicle points. Availability and live tracking are not connected.

The canonical Express implementation is `backend/src/`. The Vite entry imports `src/main.jsx` and `src/App.jsx`; obsolete root-level server, model, controller, and routing copies have been removed. Frontend pages and services under root `src/` remain.

## Run locally

1. Install the frontend dependencies from the repository root: `npm install`.
2. Install the backend dependencies: `npm ci --prefix backend`.
3. Configure backend variables in `backend/.env` or repository-root `.env` using `.env.example`. Provide a PostgreSQL `DATABASE_URL` and development `JWT_SECRET`.
4. Configure the frontend API origin in root `.env.local`:

   ```env
   VITE_API_BASE_URL=http://localhost:5000
   ```

   The frontend also accepts an origin ending in `/api` or `/api/v1`.

5. Run `npm run db:migrate --prefix backend` once against the configured database. Start the API with `npm run server:dev` and the frontend with `npm run dev` in separate terminals.

The curated hospital and ambulance directories are not seeded automatically. To review their import counts, run `npm run hospitals:sync --prefix backend` and `npm run ambulances:sync --prefix backend`; after reviewing the source records, add `-- --apply` to upsert them into PostgreSQL.

Build the frontend with `npm run build`. Run the backend test suite with `npm run server:test`; run the root geospatial/API checks with `npm test` when the backend is available.

## API areas

The backend exposes health, authentication, incidents and history, SOS, resources and allocations, hospitals and nearby search, teams and nearby search, ambulances, dashboard summary, and routing endpoints. `/api/zones` is not implemented; the map's disaster zones are local demo data.

## Deployment

- **Frontend (Vercel):** Deploy the root project to Vercel with framework preset Vite (`vercel.json`). Set `VITE_API_BASE_URL` to the deployed Railway backend origin at build time.
- **Backend (Railway):** Deploy the Express API on Railway using `backend/railway.json` (or root `railway.json`). Set root directory to `/backend`. Production requires `NODE_ENV=production`, `DATABASE_URL`, a strong `JWT_SECRET`, and the frontend origin in `FRONTEND_URL`. Health check endpoint is `/api/v1/health`.

The PostGIS migration runs `CREATE EXTENSION postgis`; use a Railway PostgreSQL image/template with PostGIS installed before running it. The application requires the database connection at startup in production and reports database readiness through health. Existing MongoDB data is not automatically migrated; it remains untouched, and must be exported and checked before switching production traffic.

## Project references

- [Backend API and environment guide](backend/README.md)
- [REST API integration notes](REST_API_INTEGRATION.md)
- [Geolocation and routing notes](GHAZIABAD_GEOLOCATION_ROUTING.md)
- [Ambulance services API, source records, and verification](AMBULANCE_SERVICES.md)
