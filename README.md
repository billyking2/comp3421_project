# COMP3421 Final Project

A full-stack online bookstore. Customers can browse and search a seeded book catalog, manage a cart, and view orders. Staff and admins have a dashboard for managing store data.

## Tech stack

- Frontend: Vue 3, TypeScript, Vite, Pinia, Element Plus
- Backend: Node.js, Express 5, TypeScript, PostgreSQL
- Authentication: bcrypt password hashes and JWTs in HTTP-only cookies

## Project structure

```text
README.md
└── source/
    ├── package.json          Runs both development servers
    ├── pnpm-lock.yaml
    ├── backend/
    │   ├── package.json
    │   ├── pnpm-lock.yaml
    │   ├── .env.example
    │   └── src/              Express API
    ├── database/
    │   ├── schema.sql
    │   └── seed.sql          Seed data
    └── frontend/
        ├── package.json
        ├── pnpm-lock.yaml
        ├── .env.example
        └── src/              Vue/Vite client
```

## Prerequisites

- Node.js 22.12+ (or Node.js 24+)
- pnpm 9+
- PostgreSQL server, installed with the `psql` command-line tools (or pgAdmin)

Install PostgreSQL and include its command-line tools during setup. Start the PostgreSQL service before creating the project database; on Windows, use the Services app and start the installed PostgreSQL service if it is not already running. Check that `psql` is available in your terminal with:

```powershell
psql --version
```

## Install dependencies

Run these commands from the repository root. The root package provides the combined development command; the backend and frontend have their own dependencies. Each `Pop-Location` returns you to the repository root before the next install:

```powershell
Push-Location source
pnpm install
Pop-Location

Push-Location source\backend
pnpm install
Pop-Location

Push-Location source\frontend
pnpm install
Pop-Location
```

## Configure environment variables

From `source`, copy each example file and edit the local `.env` files:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

The backend example (`source\backend\.env.example`) contains:

```dotenv
DB_USER=postgres
DB_HOST=localhost
DB_NAME=comp3421_project_db
DB_PASSWORD=your_local_postgres_password
DB_PORT=5432
PORT=3000
CLIENT_URL=http://localhost:5173
JWT_SECRET=replace_with_a_long_random_secret
COOKIE_SECURE=false

# Optional; required only for integration tests. Use a disposable database ending in _test.
# TEST_DATABASE_URL=postgresql://postgres:your_local_postgres_password@localhost:5432/comp3421_project_test
```

Replace `DB_USER` and `DB_PASSWORD` with your PostgreSQL credentials. Use a long random value for `JWT_SECRET`. Keep `COOKIE_SECURE=false` for local HTTP development; deployments should use HTTPS and secure cookies. `PORT` is the API port, and `CLIENT_URL` must match the frontend origin. `TEST_DATABASE_URL` is only for backend tests; percent-encode reserved characters in its username or password.

The frontend example (`source\frontend\.env.example`) contains:

```dotenv
VITE_API_URL=http://localhost:3000/api
```

This is the backend API base URL used by the frontend. Update it if you run the API at a different address or port.

Do not commit `.env` files or use the demo credentials and local settings in production.

## Database setup

Run the following commands from the repository root to create a fresh database, initialize its schema, and load the sample catalog and orders:

```powershell
psql -U postgres -c "CREATE DATABASE comp3421_project_db;"
psql -U postgres -d comp3421_project_db -f "source\database\schema.sql"
psql -U postgres -d comp3421_project_db -f "source\database\seed.sql"
```

If your PostgreSQL username or database name differs, update the commands and the corresponding values in `source\backend\.env`. The SQL files are intended for a fresh database; to reset it, drop and recreate it before applying both files again.

If PostgreSQL is running but `psql` is not available in your terminal, use pgAdmin instead: connect to your local server, create a database named `comp3421_project_db`, open its Query Tool, and execute `source\database\schema.sql` followed by `source\database\seed.sql`. Update the database connection values in `source\backend\.env` if you chose a different database name or PostgreSQL account.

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

Other seeded customer accounts also provide sample carts and orders. The shared demo password is for local testing only.

## Readiness test

Use a freshly seeded local database so the test does not alter a shared/live database:

1. Open the frontend and browse the catalog; confirm seeded books load.
2. Sign in as `alice`, add an in-stock book to the cart, then refresh the page. Confirm the item remains in the cart.
3. Place an order using **Just order**. Open the Orders page and refresh it; confirm the new order is still listed and the cart is cleared.
4. Sign out, sign in as `admin`, and open the admin dashboard.

Checkout updates the local database (order history and inventory). To repeat the test from a clean state, recreate the database and reapply `schema.sql` and `seed.sql`.

## Deployment URL

- Public DNS: <http://ec2-13-192-207-34.ap-northeast-1.compute.amazonaws.com>
- Public IP: <http://13.192.207.34>

## Third-party libraries

The main frameworks and libraries are listed in the [frontend package manifest](source/frontend/package.json) and [backend package manifest](source/backend/package.json). Refer to each package's license and notices for its terms.

## Checks and known limitations

- Frontend checks, run from `source\frontend`: `pnpm run type-check`, `pnpm run lint`, and `pnpm run build`.
- Backend tests and lint, run from `source\backend`: `pnpm test` and `pnpm run lint`. Input validation tests always run. API/database integration tests cover health checks, signup, login, cart persistence, checkout, inventory updates, and order history; they are skipped when `TEST_DATABASE_URL` is unset.
- To run the API/database integration tests, create a dedicated disposable database and set `TEST_DATABASE_URL` in `source\backend\.env`:

  ```powershell
  psql -U postgres -c "CREATE DATABASE comp3421_project_test;"
  ```

  If `psql` is unavailable, create a database named `comp3421_project_test` in pgAdmin instead. Then uncomment and update the `TEST_DATABASE_URL` example in `source\backend\.env`. `pnpm test` builds a uniquely named schema inside that database, applies `schema.sql` and `seed.sql`, and removes the test schema afterward. The database name must end in `_test`; never point this variable at a development or production database.
- The database uses a basic `payment_status` field; no external payment provider is configured.
- The schema and seed scripts are for a fresh local database, not repeatable migrations.
- Production deployment requires separate configuration for secrets, HTTPS/secure cookies, and database access.
