# Deployment setup

## Architecture

```text
Browser → Vercel (React/Vite) → Railway (Express API) → Railway PostgreSQL + PostGIS
```

The frontend sends API requests to `/api`; the backend retains both `/api` and `/api/v1` aliases. The database connection string stays in the backend environment and is never exposed through Vite.

## Vercel frontend

- Root directory: repository root
- Build: `npm run build`
- Output: `dist`
- Environment: `VITE_API_BASE_URL=https://<backend-domain>`

## Railway backend and database

1. Deploy the Express API from `backend/` using `backend/railway.json`.
2. Provide a PostgreSQL service whose server image includes PostGIS. Railway documents PostGIS availability through extension-capable templates; the default PostgreSQL offering may not include it. Check Railway's current [PostgreSQL guide](https://docs.railway.com/databases/postgresql) and [extension guidance](https://docs.railway.com/databases/database-view) for the chosen service.
3. Set backend variables: `NODE_ENV=production`, `DATABASE_URL` (use Railway's private service reference where available), `JWT_SECRET`, and `FRONTEND_URL`. Optional: `DB_POOL_MAX` (default 10), `DB_SSL=true`, `DB_SSL_REJECT_UNAUTHORIZED=true`, `JWT_EXPIRES_IN`, and `ORS_API_KEY`.
4. Run `npm run db:migrate --prefix backend` once after confirming PostGIS is installed. The migration creates the extension, tables, foreign keys, geography columns, and GiST indexes. The migration role needs extension/table creation permissions; use a restricted application role for runtime if the host supports a separate role.
5. Verify `/api/v1/health`; it reports `storage: postgresql` only after a successful live connection. Run `npm run db:check --prefix backend` and `npm run server:test` from the repo root after configuration.
6. Set Vercel's `VITE_API_BASE_URL`, then set Railway `FRONTEND_URL` to the deployed Vercel origin.

Railway data and services were not changed as part of the code integration. No database service has been created or connected from this workspace. Existing MongoDB data is not copied automatically; export and verify required records before switching live traffic.
