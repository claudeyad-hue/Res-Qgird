# ResQGrid Project Architecture

**Updated:** 2026-12-13

## Public demonstration mode

The Vite/React single-page app is a public demonstration. `/`, `/dashboard`, `/map`, `/incidents`, `/resources`, `/teams`, `/hospitals`, `/ambulances`, `/profile` and `/settings` are public. Sample incidents, response teams and resources are fictional and identified in the UI. `src/data/demoData.js` seeds and validates browser `localStorage`; edits are local to that browser and resettable. No public demo write is sent to an emergency API.

React Router maps all demo routes into the shared responsive layout. Leaflet/React Leaflet and OpenStreetMap render the 2D map; Supercluster groups incident markers. Routing uses the existing routing helper (OSRM fallback; optional ORS key). Weather uses Open-Meteo. Geocoding and geolocation are browser/external-provider features already present in the app.

Hospital pages use the bundled, attributed directory snapshot. It is not a live facility feed; availability and capacity must remain unknown unless independently verified. No ambulance fleet location, availability or live tracking is represented in the demo.

## Secured operational system

The Express API in `backend/src/` is retained as a separate operational service. It serves auth, incidents/history, SOS, resources/allocations, hospitals/availability, teams, ambulances, dashboard, routing and health routes under `/api/v1` and the compatibility `/api` alias. It uses PostgreSQL with PostGIS migrations for durable multi-user records, role checks, authentication, rate limiting, and operational relationships/audit data. These controls are required for genuine emergency reporting and administration.

The browser keeps optional Supabase staff sign-in and the protected admin account-request route. Operational service modules that the demo no longer calls were removed from frontend `src/services`; the secured backend implementation was not removed. Deployment configs and backend environment requirements remain for the real service.

## Data and secret boundaries

- Demo incident/team/resource state: browser `localStorage`; fictional only.
- Hospital directory: bundled source snapshot; not current availability.
- Real operational records: PostgreSQL/PostGIS through the secured backend.
- Credentials: server-only backend variables. Never expose `DATABASE_URL`, service-role keys, passwords or private auth secrets in a Vite `VITE_` variable.
- Routing, weather, map tiles and optional geocoding contact external providers. Provider availability and rate limits are outside this repository’s control.

## Limitations

- Local demo edits do not synchronize across browsers or devices and are not incident reports.
- The ambulance directory is empty in local demo mode because a reviewed client-side provider dataset/live feed is not included; the screen states this.
- The hospital source snapshot may be stale; check cited official sources before operational use.
- Historical repository audits found production API read failures; no production logs/database were available during this cleanup to diagnose or validate them.
- This repository configuration is not a deployment approval. The demo/backend separation must be maintained if production settings are changed.
