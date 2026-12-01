# COMP3421 Final Project — Bookstore

A full-stack online bookstore. Customers can browse and search a seeded book catalog, manage a cart, and view orders. Staff and admins have a dashboard for managing store data.

## Tech stack

- Frontend: Vue 3, TypeScript, Vite, Pinia, Element Plus
- Backend: Node.js, Express 5, TypeScript, PostgreSQL
- Authentication: bcrypt password hashes and JWTs in HTTP-only cookies

## Project structure

```text
source/
├── backend/       Express API and backend package
├── database/      PostgreSQL schema.sql and data.sql seed
└── frontend/      Vue/Vite client and public assets
```

## Prerequisites

- Node.js 22.12+ (or Node.js 24+)
- pnpm 9+
- PostgreSQL and its `psql` command-line client

## Install dependencies

Run these commands from the repository root. Each package has its own lockfile and dependencies:

```powershell
Set-Location source
pnpm install
Set-Location backend
pnpm install
Set-Location ..\frontend
pnpm install
Set-Location ..\..
```

## Configure environment variables

From `source`, copy each example file and edit the local `.env` files:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Set `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, and `DB_NAME` in `backend\.env` to match your local PostgreSQL setup. `PORT` is the API port; `CLIENT_URL` must match the frontend origin. Set `JWT_SECRET` to a long random value. Keep `COOKIE_SECURE=false` for local HTTP development; use HTTPS and secure cookies in a deployment. `VITE_API_URL` in the frontend file should point to the backend API.

Do not commit `.env` files or use the demo credentials and local settings in production.

## Create and seed the database

The following commands are run from the repository root. They create a fresh database, initialize its schema, and load the sample catalog and orders:

```powershell
psql -U postgres -c "CREATE DATABASE comp3421_project_db;"
psql -U postgres -d comp3421_project_db -f "source\database\schema.sql"
psql -U postgres -d comp3421_project_db -f "source\database\data.sql"
```

If your PostgreSQL username or database name differs, update the commands and the corresponding `DB_*` values in `source\backend\.env`. The SQL files are intended for a fresh database; to reset it, drop and recreate it before applying both files again.

## Run the application

After installing dependencies, configuring the environment, and seeding the database, start the services in separate PowerShell terminals from the repository root:

**Backend**

```powershell
Set-Location source\backend
pnpm run dev
```

**Frontend**

```powershell
Set-Location source\frontend
pnpm run dev
```

Alternatively, run both services together from `source` (the root package uses `concurrently`):

```powershell
Set-Location source
pnpm run dev
```

The frontend is at <http://localhost:5173>, and the API is at <http://localhost:3000>. Verify the backend and database connection at <http://localhost:3000/api/health>.

## Test accounts

Use the following seeded accounts to test customer and admin flows. Sign in with the username or email address; both accounts use this local-demo password:

| Role | Username | Email | Password |
|---|---|---|---|
| Admin | `admin` | `admin_user@example.com` | `COMP3421-demo` |
| Customer | `alice` | `alice@gmail.com` | `COMP3421-demo` |

Other seeded customer accounts provide sample carts and orders, but their passwords are not documented. The shared demo password is for local testing only.

## Readiness test

1. Open the frontend and browse the catalog; confirm seeded books load.
2. Sign in as `alice` and check the cart and orders pages.
3. Sign out, sign in as `admin`, and open the admin dashboard.

## Deployment

No public deployment URL is provided in this repository. Follow the local setup above to run the application.

## Checks and known limitations

- Frontend checks, run from `source\frontend`: `pnpm run type-check`, `pnpm run lint`, and `pnpm run build`.
- Backend lint, run from `source\backend`: `pnpm run lint`. The backend `pnpm test` script is a placeholder and exits with an error; no automated backend/API test suite is configured.
- The database uses a basic `payment_status` field; no external payment provider is configured.
- The schema and seed scripts are for a fresh local database, not repeatable migrations.
- Production deployment requires separate configuration for secrets, HTTPS/secure cookies, and database access.
