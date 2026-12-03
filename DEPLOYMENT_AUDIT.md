# ResQGrid deployment audit

**Audit date:** 2026-12-03. Source/configuration review plus public GET and CORS preflight checks. No deployment settings were changed.

## Deployment map

| Layer | Observed deployment | Evidence/status |
| --- | --- | --- |
| Frontend | Vercel `https://res-qgird-k1sr.vercel.app/` | HTTP 200; HTML title “UNIFIED — Disaster Response Console”; Vercel headers present |
| Backend | Railway `https://res-qgird-production.up.railway.app` | Production frontend JS bundle includes this origin; root and health return HTTP 200 |
| Database | PostgreSQL referenced through backend environment | Railway health reports connected/ready; operational query routes fail |

## Frontend build/deploy configuration

- `vercel.json`: Vite framework, `npm run build`, `dist` output, SPA rewrite to `index.html`, security/cache headers.
- `vite.config.js`: local `/api` proxy targets `http://localhost:5000`.
- Production bundle embeds Railway API origin. `src/services/apiConfig.js` reads `VITE_API_BASE_URL` at build time and strips trailing `/api` or `/api/v1` before constructing `/api/...` requests.
- Vercel response included HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, and Vercel server/cache headers.
- Local root `.env.local` was inspected without printing values; it did not provide an auditable production Vite API setting. The deployed bundle is the evidence for the live API origin.
- Checked-in `dist` contains `index-B8j9erpZ.js`, while the deployed page references `index-BeKuz9hD.js`. Generated content hashes differ; local `dist` should not be treated as proof of the exact deployed source revision.

## Backend and CORS

- Railway configuration uses Nixpacks, starts `npm start`, runs DB migrations as pre-deploy, and sets `/api/v1/health` as a deploy health check.
- Backend requires production `DATABASE_URL` and `JWT_SECRET`; frontend origin is controlled by `FRONTEND_URL`. DB SSL, pool size, JWT expiry and rate-limit settings are configurable.
- Public API root and health alias both returned 200; health says DB connected/ready.
- CORS preflight from `https://res-qgird-k1sr.vercel.app` returned 204 with that exact allowed origin for health and incidents.
- Six safe operational GET checks each returned HTTP 500. This is a production functional failure even though Vercel serves the site and Railway health passes.
- The backend health handler checks only whether `SELECT 1` succeeds. It does not check migration state or required tables. Treat the Railway health check as connectivity/liveness evidence, not proof of working data endpoints.

## Production errors and limits

The production API returned generic `INTERNAL_SERVER_ERROR` for incident, hospital, resource, team, ambulance, and dashboard-summary reads. No record content was collected. No exact cause can be established from generic responses; inspect Railway application/migration logs and the database schema with authorized access. CORS is not the apparent blocker because the public endpoints returned application-level 500 and preflight succeeded.

No Vercel or Railway console access was available, so actual environment-variable names/values in those consoles, build commit, deploy logs, and migration status are not independently confirmed. This report names expected variables from source but does not reproduce secret values.

## Required deployment checks before practical

1. Diagnose Railway 500s from server logs; verify current schema and applied migrations.
2. Make health/readiness fail if required schema is absent or incompatible.
3. Confirm deployed bundle corresponds to intended commit and API origin; inspect platform dashboards without exposing variable values.
4. After the backend repair, verify browser network requests and successful list/dashboard reads from the Vercel origin.
5. Exercise auth and operational writes only in a staging or otherwise authorized environment, with test users and disposable records.
