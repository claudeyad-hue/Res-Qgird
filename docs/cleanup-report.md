# ResQGrid Cleanup & Audit Report

> Historical audit snapshot. Its MongoDB and legacy-backend notes describe the earlier implementation; the active database is now PostgreSQL/PostGIS as documented in `backend/README.md`.

## Phase 2 & Phase 3 Audit & Actions

### 1. Deleted Obsolete Deployment & Temporary Files
- `vercel.json` (root) – Old Vercel deployment descriptor.
- `backend/vercel.json` – Obsolete backend serverless Vercel deployment config.
- `render.yaml` – Obsolete Render deployment descriptor.
- `.vercel/` directory – Stale Vercel project linkage and cached metadata.
- `scratch/` directory – Ad-hoc inspection scripts (`find_unused_files.cjs`, `find_unused_files.ps1`).
- `dist/` – Build output generated during verification tests (ephemeral).

### 2. Debugging Statements Audit
- **Frontend Source (`src/`)**:
  - `console.log`: 0 active debug logs in UI components.
  - `console.warn`: 2 graceful fallback warnings in `AppContext.jsx` (service offline detection & polling resilience). Kept for operational visibility.
  - `debugger;`: 0 occurrences found across all `.js` and `.jsx` files.
- **Backend Source (`backend/src/`)**:
  - `console.log`: Confined to server lifecycle and MongoDB connection logging in `server.js` and `database.js`.
  - `console.warn`: Used for graceful degradation alerts (e.g. static repository fallback when MongoDB Atlas is disconnected).
  - `console.error`: Centralized in error middleware and unhandled exception handlers.
  - `debugger;`: 0 occurrences found.

### 3. Dependencies Audit
- **Frontend (`package.json`)**:
  - All declared dependencies are directly referenced and in active use:
    - `leaflet` & `react-leaflet`: Disaster map, markers, popups, route layers, weather overlays.
    - `maplibre-gl`: High-fidelity 3D terrain and map rendering (`ThreeDMap.jsx`).
    - `react`, `react-dom`, `react-router-dom`: Core application rendering & routing.
    - `supercluster`: Incident marker clustering algorithms (`IncidentClusters.jsx`).
    - `@vitejs/plugin-react` & `vite`: Build engine and HMR server.
    - `oxlint`: Fast linter dev dependency.
- **Backend (`backend/package.json`)**:
  - All declared production packages (`express`, `mongoose`, `cors`, `helmet`, `jsonwebtoken`, `bcryptjs`, `dotenv`, `express-rate-limit`) are actively utilized across routers, middleware, controllers, and services.

### 4. Duplicate Source Code & Architecture Inspection
- Identified that `src/` contains both frontend code and legacy/duplicate backend modules (`src/controllers/`, `src/routes/`, `src/middleware/`, `src/models/`, `src/config/`, `src/app.js`, `src/server.js`).
- The canonical backend resides under `backend/src/` with its own isolated `package.json`, environment configurations, and static fallback repositories.
- Note: `src/utils/geoUtils.js` and `src/utils/bodyScrollLock.js` are required by frontend components.

### 5. Environment & Secrets Security Audit
- `.gitignore` (both root and backend) properly ignores `.env`, `.env.local`, `.env.*.local`, and `backend/.env`.
- Live environment configurations (`.env`, `.env.local`, `backend/.env`) are preserved locally and protected from deletion or exposition.
- Safe `.env.example` templates exist for both frontend and backend configurations.
