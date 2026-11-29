# ResQGrid REST API integration

This reference reflects the active Express implementation in `backend/src/` and frontend services under `src/services/`.

## Base URL

Set the frontend build variable `VITE_API_BASE_URL` to the backend origin, such as `http://localhost:5000`. An origin ending in `/api` or `/api/v1` is normalized. The API is mounted under both `/api` and `/api/v1`.

## Endpoint map

| API area | Methods and paths | Frontend integration |
|---|---|---|
| Health | `GET /health` | Login status indicator |
| Authentication | `POST /auth/login`, `POST /auth/register`, `GET /auth/me` | Login/session refresh |
| Incidents | `GET/POST /incidents`, `GET/PATCH/PUT/DELETE /incidents/:id`, `PATCH /incidents/:id/status` | Incident list, report, and updates |
| Incident geography/history | `GET /incidents/nearby?latitude=&longitude=&radiusKm=`, `GET /incidents/:id/history` | PostGIS incident radius search and update history |
| SOS | `POST /sos`, authenticated `GET /sos`, `GET /sos/:id`, `PATCH /sos/:id/status`, `GET /sos/nearby` | Emergency requests and response search |
| Teams | `GET/POST /teams`, `GET/PUT/PATCH/DELETE /teams/:id`, `PATCH /teams/:id/status` | Team list and status updates |
| Resources | `GET/POST /resources`, `GET/PUT/PATCH/DELETE /resources/:id`, `PATCH /resources/:id/status` | Resource list and allocation |
| Hospitals | `GET/POST /hospitals`, `GET/PUT/PATCH/DELETE /hospitals/:id`, `GET /hospitals/nearest` | Hospital list and nearest-hospital routing |
| Geospatial search | `GET /hospitals/nearby`, `GET /teams/nearby`, `GET /ambulances/nearby` | PostGIS distance and radius queries |
| Dashboard | `GET /dashboard/summary` | API endpoint; dashboard UI currently derives several values locally |
| Routing | `POST /routes/incident`, `POST /routes/hospital` | Backend route endpoints |

`GET /zones` and hospital transfer requests are not API endpoints. Zones and transfer-request confirmation remain local UI behavior.

## Response shape

Single-record and summary responses use `{ success, message, data }`. List responses use the same envelope and include pagination metadata. Frontend services unwrap the `data` field.

## Authentication and writes

Login returns a backend-signed bearer token. Public registration always creates a `viewer` account; clients cannot select an elevated role. Production writes require a valid token and role. Do not treat local demo data or local UI state as an authenticated operational record.

## Data durability

The active backend uses PostgreSQL and PostGIS through a pooled `pg` connection. It has no in-memory operational-data fallback. The migration file defines foreign keys and spatial GiST indexes. Existing MongoDB data is not deleted or copied automatically.

## Local development

Set a private `DATABASE_URL` and development JWT secret using `.env.example`, then run `npm run db:migrate` from `backend/`. Start the backend from `backend/` with `npm run dev`, then set `VITE_API_BASE_URL=http://localhost:5000` for the Vite frontend.
