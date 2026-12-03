# ResQGrid technical audit report

**Audit date:** 2026-12-03
**Scope:** Read-only inspection of the checked-out source and configuration, plus safe public HTTP GET/CORS checks. No accounts were created, no emails sent, no database credentials used, and no source or deployment settings were changed. The five audit documents are the only files created for this audit.

## Executive summary

ResQGrid is a React 19/Vite 6 single-page application with an Express 4 API intended to use PostgreSQL. The Vercel website is publicly deployed and returns HTTP 200. The public Railway API is also deployed: its root and health endpoints return HTTP 200, its health response reports PostgreSQL connected, and the Vercel origin passes CORS preflight.

The application is **not operational end to end at audit time**. Safe GET requests to the public incident, hospital, resource, team, ambulance, and dashboard-summary endpoints all returned HTTP 500 with a generic internal-server-error response. The health check only executes `SELECT 1`; it does not check that application tables/migrations exist, so “database connected” does not mean the API schema is usable. No production logs or database access were available to identify the specific 500 cause.

Authentication code exists server-side, but the frontend currently routes `/login` straight to `/dashboard`, has no registration page, and does not protect application routes. Gmail verification, password reset, and email sending are not implemented. A source `Login.jsx` exists but is not reachable through the current route table.

## Component status

| Component | Technology | Implemented | Deployed | Working |
| --- | --- | --- | --- | --- |
| Frontend | React 19, Vite 6, React Router 7, Leaflet/MapLibre | Yes | Yes — Vercel returns 200 | Page shell is served; data-backed experience is impaired by API 500s |
| Backend | Node.js, Express 4, `pg` | Yes | Yes — Railway root/health return 200 | Health responds; sampled operational GET endpoints return 500 |
| Database | PostgreSQL via `pg` | Connection and migration code exist | Health reports connected | Connection verified; app schema/data availability not verified; API queries fail |
| Registration | Express route, bcryptjs, PostgreSQL | Backend only; viewer account registration | Endpoint is part of deployed API | Not tested; no frontend form; cannot confirm DB-backed operation |
| Login | Express route, bcryptjs, JWT | Backend and unused frontend form | Endpoint is part of deployed API | Not tested without credentials; UI route redirects away |
| Gmail verification | None found | No | No | No |
| APIs | Express REST routes under `/api` and `/api/v1` | Yes | Yes | Health works; six sampled operational GET APIs return 500 |
| Dashboard | React dashboard, API-backed operational cards | UI and backend summary route exist | Frontend deployed | Dashboard endpoint returns 500; data-backed dashboard not verified working |

“Deployed” means the public hostname answered or the deployed bundle disclosed its API target, not that every feature is functional. Full evidence and limitations are in the focused reports below.

## Frontend inventory and behavior

- Framework/dependencies declared in `package.json`: React `^19.2.8`, React DOM `^19.2.8`, Vite `^6.4.3`, React Router DOM `^7.18.4`, React Leaflet `^5.0.0`, Leaflet `^1.9.4`, and MapLibre GL `^6.18.0`.
- Routes in `src/App.jsx`: `/`, `/dashboard`, `/map`, `/incidents`, `/resources`, `/hospitals`, `/ambulances`, `/profile`, `/settings`; unknown paths redirect to `/dashboard`. `/login` also redirects to `/dashboard`. There is no route guard.
- Dashboard presents operational counts, incident map, activity, resource utilization, and hospital directory. These depend on context data; backend failures leave most operational feeds unavailable.
- Map includes Leaflet/MapLibre layers, incident markers/clusters, hospital and ambulance markers, filters, location selection, and route/weather integrations. Disaster zones are explicitly local/demo-oriented; `zoneService.getZones()` returns an empty array.
- Incident reporting, status changes, team assignment, resource allocation, and hospital availability have UI/service code that calls backend endpoints. Their public data API dependencies currently fail; writes were not attempted.
- Hospital directory has a bundled `INITIAL_HOSPITALS` dataset as a fallback. Source metadata includes stale/reverification labels, and displayed live availability is explicitly not connected absent current API data.
- `src/data/ghaziabadHospitals.js` and backend `src/data/ghaziabadHospitals.js` / `ghaziabadAmbulances.js` contain curated source records. Sync scripts exist; their application to the live DB was not run or confirmed. These static records are not proof of live database rows.
- Weather uses the public Open-Meteo endpoint; road routing code uses OSRM and optionally OpenRouteService (`VITE_ORS_API_KEY`). External provider behavior was not probed as part of this audit.
- Persistence in the browser: `localStorage` stores theme and notification preferences. Legacy incident/team local-storage keys are removed. Authentication JWT is stored in `sessionStorage` (`resquard_auth_token`). Incident/team service arrays are in-memory caches, not durable persistence.

## Verified production checks

On 2026-12-03, the Vercel project returned HTTP 200 and served the expected “UNIFIED — Disaster Response Console” HTML with Vercel response headers. Its public JavaScript bundle contains the Railway API origin `https://res-qgird-production.up.railway.app`.

Read-only checks to that Railway origin returned HTTP 200 for `/`, `/api/v1/health`, and `/api/health`. The health response reported `database: connected`, `readiness: ready`, and `storage: postgresql`. CORS OPTIONS preflight for both health and incident URLs returned 204 and allowed `https://res-qgird-k1sr.vercel.app`.

Read-only GET requests to `/api/incidents`, `/api/hospitals`, `/api/resources`, `/api/teams`, `/api/ambulances`, and `/api/dashboard/summary` all returned HTTP 500, `success: false`, `INTERNAL_SERVER_ERROR`. Responses were examined only for status and generic error metadata, not record contents.

The checked-in `dist/` JavaScript filename differs from the production Vercel bundle filename. This proves the local generated artifact is not byte-identical to the deployed hashed artifact; it does not identify which source revision is live.

## Prioritized fixes before the mini-project practical

1. **P0 — Restore and verify operational API queries.** Inspect Railway logs and run the read-only database status check with authorized production access. Determine why all six sampled GET endpoints fail, then confirm migrations and required tables. Recheck the same public GETs and browser-loaded dashboard after the repair.
2. **P0 — Make readiness schema-aware.** Extend the operational readiness check to verify the required schema/migration state (without exposing credentials). A successful `SELECT 1` must not advertise API readiness when endpoint queries fail.
3. **P0 — Protect application access.** Add a real protected-route flow and connect `/login` to the sign-in page. Keep public registration at least-privilege or limit it according to the practical’s requirements; ensure server authorization remains authoritative.
4. **P1 — Confirm actual deployed configuration and artifact.** Compare the deployed source commit/build with the intended repository revision; check Vercel `VITE_API_BASE_URL`, Railway production variables and migration logs through hosting dashboards. Do not publish variable values.
5. **P1 — Validate role and write flows.** With authorized test credentials and a non-production/staging environment, exercise registration, login, `/auth/me`, logout, role restrictions, incident/report workflow, assignment, resource allocation, and hospital availability. Do not create a production account as part of this audit.
6. **P1 — Align database documentation with migration reality.** Current migration SQL creates ordinary latitude/longitude columns and B-tree coordinate indexes; no `CREATE EXTENSION postgis`, `geography`/`geometry`, or GiST index was found, despite PostGIS claims in project documentation/config naming.
7. **P2 — Clarify demo and live data.** Label static hospital/ambulance source listings and empty zone/demo data clearly; make live availability status reflect API failures instead of implying operational connectivity.
8. **P2 — Decide whether email verification/reset are required.** Neither Gmail verification nor password recovery exists in the inspected code. If the practical requires them, implement and verify them separately; no real email should be sent during setup checks.

## Detailed audit documents

- [Database audit](DATABASE_AUDIT.md)
- [Backend/API audit](BACKEND_API_AUDIT.md)
- [Authentication audit](AUTHENTICATION_AUDIT.md)
- [Deployment audit](DEPLOYMENT_AUDIT.md)

## Evidence limits

No production database credentials, Railway logs, Vercel environment-variable dashboard, known test account, or mail-provider configuration were available. Therefore the exact SQL failure, live schema/table counts, existing production users/records, real login/registration outcomes, and secret presence/values cannot be confirmed. Secrets are not reproduced in this report.
