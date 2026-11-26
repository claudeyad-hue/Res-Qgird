# Deployment Configuration (Phase 4)

This document describes the modern deployment architecture established in Phase 4 for ResQGrid.

---

## Architecture Overview

```
               ┌────────────────────────────────────────────────────────┐
               │                     User Browser                       │
               └───────────────────▲─────────────────▲──────────────────┘
                                   │                 │
                      Static Assets & SPA      API Requests (Bearer JWT)
                                   │                 │
               ┌───────────────────┴───────┐   ┌─────┴──────────────────┐
               │      Vercel Frontend      │   │     Railway Backend    │
               │        (Vite React)       │   │    (Express Node.js)   │
               │                           │   │                        │
               │ • Config: vercel.json     │   │ • Config: railway.json │
               │ • Build: npm run build    │   │ • Nixpacks / Procfile  │
               │ • Dist: dist/             │   │ • Health: /api/v1/health
               └───────────────────────────┘   └───────────┬────────────┘
                                                           │
                                                   MongoDB Connection
                                                           │
                                               ┌───────────▼────────────┐
                                               │      MongoDB Atlas     │
                                               │  (Operational Records) │
                                               └────────────────────────┘
```

---

## 1. Frontend: Vercel

The frontend is a Vite + React 19 Single Page Application located in the repository root.

### Configuration File: `vercel.json`
- **Framework:** `vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Rewrites:** Routes all non-asset requests (`/(.*)`) to `/index.html` to support client-side React Router navigation (`/map`, `/hospitals`, `/ambulances`, `/incidents`, `/resources`, etc.).
- **Security Headers:**
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `X-XSS-Protection: 1; mode=block`
  - `Referrer-Policy: strict-origin-when-cross-origin`
- **Cache-Control:** Immutable 1-year caching for hashed static assets under `/assets/`.

### Vercel Environment Variables
| Variable | Description | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Public origin of the deployed Railway backend | `https://resquard-api.up.railway.app` |

---

## 2. Backend: Railway

The backend is an Express 4 application located in `backend/`.

### Configuration Files:
- **`backend/railway.json`**:
  - `builder`: `NIXPACKS`
  - `startCommand`: `npm start`
  - `healthcheckPath`: `/api/v1/health`
  - `healthcheckTimeout`: 100 seconds
  - `restartPolicyType`: `ON_FAILURE` (max 10 retries)
- **`backend/nixpacks.toml`**: Specifies Node.js 20 environment and `npm ci` install.
- **`backend/Procfile`**: Provides process declaration (`web: npm start`).
- **`railway.json`**: Root-level fallback configuration for monorepo setups targeting the backend.

### Railway Environment Variables
| Variable | Required | Description | Example |
|---|---|---|---|
| `NODE_ENV` | Yes | Set to production | `production` |
| `PORT` | Auto | Injected automatically by Railway | (Do not manually hardcode) |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string | `mongodb+srv://user:pass@cluster.mongodb.net/resquard?retryWrites=true&w=majority` |
| `JWT_SECRET` | Yes | Cryptographically strong secret key | `super-secret-random-32-chars-key` |
| `FRONTEND_URL` | Yes | Allowed CORS origin (Vercel frontend) | `https://resquard.vercel.app` (comma-separated for multiple) |
| `JWT_EXPIRES_IN` | Optional | Expiry duration for JWT tokens | `7d` (default) |
| `ORS_API_KEY` | Optional | OpenRouteService key (falls back to OSRM) | (optional) |

---

## 3. Deployment Steps

### Step 1: Deploy Backend to Railway
1. Go to [Railway Dashboard](https://railway.com) and create a new project.
2. Connect your GitHub repository (`Res-Qgird-project`).
3. Set the **Root Directory** to `/backend` in Service Settings.
4. Add the required environment variables: `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, and `FRONTEND_URL`.
5. Deploy the service. Verify the deployment by visiting:
   ```
   https://<your-railway-domain>/api/v1/health
   ```
   The health check should respond with `200 OK` and `"status": "ok"`.

### Step 2: Deploy Frontend to Vercel
1. Go to [Vercel Dashboard](https://vercel.com) and import the repository.
2. Leave root directory as `./` (repository root). Vercel will detect Vite.
3. In **Environment Variables**, set:
   - `VITE_API_BASE_URL` = `https://<your-railway-domain>`
4. Deploy the project.
5. Copy the production Vercel URL and add/update it in Railway's `FRONTEND_URL` environment variable.
