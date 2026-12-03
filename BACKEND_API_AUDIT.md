# ResQGrid backend and API audit

**Audit date:** 2026-12-03. Public HTTP checks were read-only. No write endpoints were called.

## Implementation

- Technology: Node.js ES modules, Express `^4.21.2`, `pg` `^8.23.1`; source entry `backend/src/server.js`, app composition `backend/src/app.js`.
- Hosting configuration: Railway Nixpacks in `backend/railway.json` and root `railway.json`; deploy config sets `npm start`, migration pre-deploy, and `/api/v1/health` health path.
- Layering: route modules, controllers, service classes, SQL repositories, environment/database config, and middleware are present under `backend/src/`.
- Middleware: Helmet, CORS allowlist, express-rate-limit on `/api`, JSON parsing, 404 and centralized error handlers. Production trusts one proxy hop.
- Routes mount under both `/api/v1` and backward-compatible `/api`.

## Route inventory

| Area | Public route shapes (both `/api` and `/api/v1`) | Source implementation |
| --- | --- | --- |
| Health | `GET /health` | `routes/healthRoutes.js` |
| Authentication | `POST /auth/register`, `POST /auth/login`, protected `GET /auth/me`, admin `PATCH /auth/users/:userId/hospitals` | `routes/authRoutes.js` |
| Incidents | `GET /incidents`, `/nearby`, `/:id`; protected-role `GET /:id/history`; create/update/status/delete | `routes/incidentRoutes.js` |
| SOS | `POST /sos`, protected list/detail/nearby/status | `routes/sosRoutes.js` |
| Hospitals | list/detail/nearby/nearest; create/update; availability/status; delete | `routes/hospitalRoutes.js` |
| Teams | list/detail/nearby; create/update/status/delete | `routes/teamRoutes.js` |
| Resources | list/detail; create/update/status; allocations; delete | `routes/resourceRoutes.js` |
| Ambulances | list/detail/nearby; admin writes and verification | `routes/ambulanceRoutes.js` |
| Dashboard | `GET /dashboard/summary` | `routes/dashboardRoutes.js` |
| Routing | `POST /routes/incident`, `/routes/hospital` | `routes/routingRoutes.js` |

There is no zones route; frontend `zoneService` returns an empty array.

## Production API checks

The production frontend bundle discloses `https://res-qgird-production.up.railway.app` as its API base. On 2026-12-03:

| Request | Result |
| --- | --- |
| Railway `/` | 200, API online |
| `/api/v1/health` and `/api/health` | 200; database connected/ready, PostgreSQL |
| CORS preflight for Vercel origin | 204; allows `https://res-qgird-k1sr.vercel.app` |
| `GET /api/incidents` | 500, generic `INTERNAL_SERVER_ERROR` |
| `GET /api/hospitals` | 500, generic `INTERNAL_SERVER_ERROR` |
| `GET /api/resources` | 500, generic `INTERNAL_SERVER_ERROR` |
| `GET /api/teams` | 500, generic `INTERNAL_SERVER_ERROR` |
| `GET /api/ambulances` | 500, generic `INTERNAL_SERVER_ERROR` |
| `GET /api/dashboard/summary` | 500, generic `INTERNAL_SERVER_ERROR` |

This verifies the API process and DB connectivity, but not successful operational API function. The generic responses do not establish the underlying error; Railway logs are needed. Health probes only `SELECT 1`, which likely explains why it can say ready while data routes fail.

## Security and configuration observations

- Required in production: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`; frontend origin configured with `FRONTEND_URL` for CORS. Optional config includes pool size, DB SSL/CA, JWT expiry, and rate limits. Routing can optionally use `ORS_API_KEY`; frontend ORS has separate public build variable `VITE_ORS_API_KEY`.
- CORS is allowlist-based, and the deployed Vercel origin was allowed. Credentialed CORS is enabled. No secret values are included here.
- Most writes require a token/role in production. Some operational reads are unauthenticated (incidents, hospitals, resources, teams, ambulances, dashboard summary), so review whether operational data should be public.
- SOS creation permits optional authentication. Reads/updates require roles.
- Error responses hide internal details in production; this is good for disclosure control but makes provider logs necessary for diagnosis.
- API server uses PostgreSQL only; there is no in-memory operational fallback.

## Missing/unverified

- Exact 500 cause and production SQL schema are not known; no Railway logs/DB inspection credentials were supplied.
- Successful CRUD, authorization, query filters/pagination, and routing behavior were not tested; no mutations were performed.
- Backend behavior for `/zones` is not implemented.
- Health readiness should include schema/migration validation, not only database socket/query connectivity.
