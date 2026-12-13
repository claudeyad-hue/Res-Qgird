# ResQGrid Simplification Report

**Audit date:** 2026-12-13
**Scope:** Repository source, route tree, frontend services and components, backend routes/services/migrations, package manifests, deployment configuration, existing audit documents, and current working-tree state. The existing working-tree changes were present before this task and are preserved.

## Executive summary

ResQGrid is a React 19/Vite SPA paired with an Express/PostgreSQL/PostGIS API. The frontend has a dashboard, map, incidents, resources, teams, hospitals, ambulance directory, account requests, profile, and settings. It contains a sophisticated Leaflet map with optional MapLibre 3D, weather, geocoding, routing, clustering, and several API wrappers. The backend has real operational record endpoints, authentication, authorization, rate limiting, health checks, and SQL migrations.

The repository’s prior audit, dated 2026-12-03, recorded public Railway health success but HTTP 500 responses for sampled operational GET endpoints. That is historical evidence, not a fresh production check. There is no production database/log access in this repository inspection. A public demo must not silently write to that operational API or label seed records as real. This cleanup therefore moves the browser UI to an explicitly simulated local demo while retaining the production backend and its security gates for any separately configured operational deployment.

## Page and feature inventory

| Route | Page / feature | Source and notes |
| --- | --- | --- |
| `/`, `/dashboard` | Main dashboard, summary cards, active incidents, map preview, resource/activity summaries, hospital directory snippet | `src/pages/Dashboard.jsx`; previously also requested an API summary while unauthenticated |
| `/map` | Emergency map, incident/hospital/team/ambulance layers, search, layer controls, routing, weather, location controls | `src/pages/Map.jsx`, `src/components/map/*`; complex Leaflet implementation; disaster zones have no API (`zoneService` returns empty) |
| `/incidents` | Incident list/filter, report, details, workflow/status, assignment, edit/delete | `src/pages/Incidents.jsx`, `src/components/incidents/*`, incident services |
| `/resources` | Resource list/filter, edit/create/delete, allocation | `src/pages/Resources.jsx`, resource components/service |
| `/teams` | Response team list/filter and record management | `src/pages/Teams.jsx`, team service |
| `/hospitals` | Hospital directory, search, detail drawer, availability controls | `src/pages/Hospitals.jsx`, hospital components/service, bundled Ghaziabad directory |
| `/ambulances` | Attributed service directory and verified provider map; explicitly no live vehicle tracking | `src/pages/Ambulances.jsx`; API-dependent |
| `/profile`, `/settings` | Profile and local appearance/notification settings | `src/pages/Profile.jsx`, `src/pages/Settings.jsx` |
| `/account-requests` | Administrative account-request queue | `src/pages/AccountRequests.jsx`; genuine admin/backend purpose |
| `/login`, `/register`, `/auth/callback`, `/forgot-password`, `/reset-password` | Auth, registration, recovery routes | Supabase Auth integration and backend identity mapping; over-complex for public demonstration, retained as security architecture for real operations unless separately removed after dependency review |
| `*` | Unknown routes redirect to `/` | `src/App.jsx` |

Additional shared UI includes responsive sidebar/header/layout, toast, modal/drawer/confirmation components, dashboard cards, incident/resource/hospital editors, map overlays, routing controls, and report forms.

## Connections and data dependencies

### Frontend

- `VITE_API_BASE_URL` selects the Express API. API clients currently connect incidents, teams, hospitals, resources, ambulances, dashboard summaries, and account/auth actions. The unauthenticated dashboard had a separate summary request; authenticated views poll data every 25 seconds.
- Supabase JS is used for browser auth/session and Supabase access-token delivery to the Express backend. Root `supabase/migrations/202612040001_profiles.sql` and backend migration `007_supabase_auth_identity.sql` support identity/profile mapping.
- Leaflet + OpenStreetMap tiles render the 2D map. MapLibre GL is an optional 3D path. Supercluster supports marker clustering.
- OSRM is used as routing fallback; OpenRouteService is optional via `VITE_ORS_API_KEY`. Open-Meteo supplies weather. Nominatim-backed geocoding and browser geolocation are external/browser integrations.
- Browser localStorage currently persists theme and notification preferences; incident/team legacy keys are explicitly removed. Current operational record caches are not durable browser persistence.

### Backend and database

- `backend/src/app.js` mounts health, auth, incident, resource, hospital, ambulance, SOS, team, dashboard, and routing routes at both `/api/v1` and `/api`.
- Express/PostgreSQL/PostGIS services persist real user/role, incident/history, SOS, team, hospital/capacity, resource/allocation, and ambulance records. Migrations include PostGIS and schema evolution. Railway and Vercel configs describe separate deployments.
- Backend access controls are materially important: production write routes require authenticated roles; SOS reporting has separate guarded semantics. Do not weaken or delete these controls to make the demo convenient.
- Historical `PROJECT_AUDIT.md` and `RESQGRID_AUDIT_REPORT.md` report production operational reads returning 500 while health reports database connectivity. Exact cause is unverified here.

## Dead, incomplete, redundant, or risky paths identified

- The app combines a public dashboard with protected routes; unauthenticated users are redirected away from the core requested modules. This is the main mismatch for demonstration use.
- The dashboard also fetches a separate public API summary, resulting in multiple sources of truth.
- Demo/local fallback behavior is inconsistent: hospitals have a bundled directory, while incidents/resources/teams/ambulances are empty without API data. Incidents and teams services remove old local demo keys.
- Zones have a service/UI path but no backend endpoint; bundled zones are not operational data.
- Browser notification preferences and critical-incident polling require API-connected live data and imply real-time alerts; unsuitable for a local demo unless clearly labeled and disabled.
- The 3D MapLibre path adds dependency and complexity beyond core mapping. Its removal is not presumed until actual imports/usage are confirmed.
- Auth registration, callback, recovery, role requests, Supabase browser auth and backend identity linkage are excessive for a demonstration flow but remain relevant to secured operations.
- API endpoint duplication at `/api` and `/api/v1` is intentional backward compatibility, not dead by itself.
- No unused package is declared solely on the basis of manifest presence; actual import graph must be checked before any dependency deletion.
- `.env.local` and `backend/.env` exist. Values were deliberately not read or copied into this report. Their presence and usage should be reviewed locally; no secret value is included here.

## Safety boundary and simplification decision

Public demonstration mode should use a clearly labeled simulated dataset, browser localStorage for demo edits, and no connection to real operational writes. Incident/resource/team/report actions in demo mode must never be presented as received by emergency services. Live availability, dispatch status, responder locations, and hospital capacity must be clearly identified as simulated or unknown. The Express/PostgreSQL system remains necessary for real, multi-user operational use; database-backed records, server authorization, audit history and access controls are not replaced by localStorage.

## Work planned

1. Keep this audit report as the pre-change repository assessment.
2. Provide public navigation to the existing modules in demo mode.
3. Seed clearly identified simulated incidents/resources/teams and make CRUD/status/filter work with localStorage persistence and reset.
4. Label the map and dashboards as simulated; retain truthful source/availability notes for hospital and ambulance directories.
5. Retain the separate secured backend and its production authorization controls; do not remove database tables/endpoints without verified production data migration and dependency review.
6. Remove only confirmed dead frontend services/dependencies and repair route/data usage where safe.
7. Run build/lint and available tests, recording actual results in the changelog and architecture document.

## Evidence limits

This is a source inspection, not a fresh browser test of the deployed site, production API check, database inspection, or production-config audit. The pre-existing audit documents contain older public checks. No write was made to the deployed site or any external system.

## Completed changes and verification (2026-12-13)

- Public demo routes now use browser-local simulated incident/team/resource data, with local create/edit/delete/status/allocation and a confirmed reset. Demo report submissions explicitly say they do not contact emergency services.
- Removed MapLibre 3D and its package (the production JS output fell from approximately 858.54 kB plus a 1,119.84 kB 3D chunk to a single 854.35 kB bundle). Removed operational frontend API service modules after confirming no remaining frontend references.
- Preserved the secured backend, PostgreSQL/PostGIS, authentication and role controls because they remain required for actual operations.
- Production build passed with a Vite warning that the main bundle exceeds 500 kB. Lint passed with warnings. Demo CRUD/persistence tests passed. Existing geospatial tests passed 31/31; OSRM was unreachable and the test confirmed routes are not fabricated. Full `npm test` could not finish because backend tests require an unavailable `DATABASE_URL`.
- No browser-based route, map-control, or responsive viewport run was performed. Production data, deployed behavior and migrations remain unverified in this workspace.
