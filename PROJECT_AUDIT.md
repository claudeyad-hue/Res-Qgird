# UNIFIED (ResQGrid) Live Site Audit

Audit date: 2026-11-29

## Scope and evidence

- Opened the deployed Dashboard in Chrome at `https://res-qgird-k1sr.vercel.app/dashboard` and inspected the rendered page at a narrow viewport (about 526 × 816). The header and current-situation bar were visible, dashboard cards wrapped into two columns, the mobile navigation was collapsed behind its menu button, and the incident map remained in its card below the cards. No overlap was visible in the captured viewport. The lower portion of the map was below the fold; scrolling could not be completed because browser input was being taken over during the attempt.
- Read the deployed Live Map page's browser accessibility tree at `/map`. It exposed the existing 2D/3D toggle, locate, fit, reset, fullscreen, zoom, map layers, incident routing, and hospital routing controls. The controls were not activated, so their behavior is not marked as tested.
- Reviewed the user-provided desktop screenshot of `/ambulances`. It shows an “An unexpected internal server error occurred” message, zero source-backed records, zero mapped locations, and live vehicle tracking marked “Not connected.” This screenshot is evidence of the rendered error, but it does not expose the HTTP status or the browser Network panel.
- Inspected frontend API configuration, the ambulance service, backend route/controller/repository, migration, and production error handler. No Railway runtime logs or database access were available in this session.

## Pages inspected

| Page | Result |
| --- | --- |
| Dashboard | Opened in Chrome at a narrow viewport. Cards and map card appeared in normal flow in the captured view; backend data sections showed empty states. No scroll or desktop/tablet comparison completed. |
| Live Map | Browser accessibility tree inspected. Map and control labels were present; visual interaction checks were not completed. |
| Ambulances | User screenshot reviewed. Page displayed a generic server error and no source-backed records. |
| Incidents | Not opened during this browser session. |
| Resources | Not opened during this browser session. |
| Hospitals | Not opened during this browser session. |
| Profile | Not opened during this browser session. |
| Settings | Not opened during this browser session. |

## Map checks

- Dashboard map containment: visually observed inside its card at the narrow viewport; no overlap was visible in that captured viewport.
- Scroll behavior, sidebar interaction while scrolling, and map position after scroll: not verified.
- 2D/3D switching, zoom in/out, reset, fit incidents, layer panel, fullscreen entry/exit, location permission, incident routing, and hospital routing: not activated. The Live Map page showed zero incidents and routing actions disabled pending incident selection. Location permission was not requested.
- Responsive coverage: only a narrow dashboard viewport was observed. Desktop, tablet, and mobile emulation were not tested. Forms, tables, and all responsive navigation states were not tested.

## API and integration

- Ambulance page code requests `GET /api/ambulances?limit=100`. The backend mounts its versioned router at both `/api/v1` and `/api`, and the public GET route is present.
- The backend repository query reads `ambulances` and left-joins `ambulance_facilities`; the checked migration defines both tables. This code inspection does not establish which statement failed in production.
- The deployed page screenshot displays the production generic internal-server-error message. The backend error handler replaces production 500 details with this generic message and logs the underlying exception to the server console. Railway logs and a direct Network response were unavailable, so the underlying exception and exact HTTP status remain unverified.
- Incidents, teams, ambulances, resources, and hospitals API responses were not independently inspected in the browser Network panel. No API is reported as healthy based on this audit.
- Dashboard displayed zero active incidents, zero critical incidents, zero deployed/assigned units, and empty resource/recent-activity states; it displayed 23 hospital directory listings and 2 mapped locations. This confirms rendered content only, not API response status or freshness.

## Follow-up after the provided Ambulances screenshot

- The user asked to restore the ambulance sidebar sign; `🚑` has been restored.
- The red page message comes from the backend's generic production 500 response. The source handler logs the underlying exception as `[Server Error] GET ...` in Railway logs. The local read-only database status command could not connect because this workspace has no `DATABASE_URL`, and the Railway CLI is not installed.
- The repository's Railway configs contain a pre-deploy migration command, and the migration defines the ambulance tables. The runtime schema and exception were not available to confirm, so no backend or database change was made.
- No API configuration or deployment setting was changed.

## Remaining checks

- Inspect the actual `/api/ambulances` Network response and Railway log line for the matching request to identify the server exception. Until then, the server error remains unresolved.
- Browser-test all remaining pages, map controls, fullscreen return behavior, scrolling, and desktop/tablet/mobile sizes.
- Recheck dashboard data/API requests after the ambulance server exception is resolved.
