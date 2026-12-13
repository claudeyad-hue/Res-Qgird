# Cleanup Changelog

**Date:** 2026-12-13

## Simplified public demonstration

- Made dashboard, map, incident, resource, team, hospital, ambulance, profile and settings routes available without signing in. Staff sign-in remains optional; the administrator account-request route remains protected.
- Replaced empty/API-dependent incident, team and resource feeds with explicitly fictional sample records stored in browser `localStorage`.
- Connected incident report/edit/status/delete, resource create/edit/delete/allocation and responder create/edit/delete to local demo state. Added reset-to-samples action with confirmation.
- Removed operational API polling and browser critical-incident alerts from the public demo. Demo mutations never call the operational backend.
- Added persistent simulated-data notice and simulated labels on demo map popups. Hospital directory listings remain attributed source snapshots; current availability is unknown. Ambulance tracking/provider records remain unconnected and are not fabricated.
- Kept the real backend and PostgreSQL/PostGIS schema, auth, role checks, SOS handling and operational endpoints. These remain necessary for the separately secured real multi-user system.

## Removed dead frontend complexity

- Removed the MapLibre 3D renderer, its toggle/styles, and `maplibre-gl` dependency. Leaflet 2D map, OpenStreetMap, incident/resource/responder markers, layer controls, filters and routing remain.
- Removed unreferenced frontend API service modules for incidents, teams, zones, hospitals, ambulances, resources, dashboard summary and generic operational CRUD. The API client/config/auth services remain for optional staff authentication and admin requests.
- Removed the unauthenticated dashboard summary request and 25-second operational data polling.

## Retained

- Existing React/Vite/React Router, Leaflet/React Leaflet/Supercluster stack and current visual identity.
- Optional Supabase-backed staff sign-in and protected administrator account-request workflow.
- Secured Express/PostgreSQL/PostGIS backend, migrations, auth middleware, role authorization, rate limits, SOS and routing endpoints.
- Hospital directory, source/verification notices, local theme preference, geolocation, OSRM routing fallback and external weather/map tiles.

## Verification

- `npm run build`: passed. The optional 3D chunk was removed; Vite still warns that the main JS bundle is 854.35 kB minified.
- `npm run lint`: passed with existing/style warnings in React effects, date rendering and backend middleware; no lint errors.
- `npm run test:demo`: passed (seed labels, CRUD, validation, browser storage persistence/reset).
- `npm run test:geo`: passed, 31 checks. Public OSRM was unreachable during its optional route check; the test verified no fabricated route is returned.
- `npm test`: geospatial checks passed, then backend tests stopped because `DATABASE_URL` is not configured.
- Route rendering, interactive map controls and mobile viewport behavior were not browser-tested in this pass. No deployment or database migration was run.
