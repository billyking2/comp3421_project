# COMP3421 Bookstore

A full-stack online bookstore with a Vue 3 and TypeScript frontend, an Express and TypeScript API, and a PostgreSQL database.

## Prerequisites

- Node.js 22.18+ or 24.11+
- pnpm 9 or newer
- PostgreSQL and the `psql` command-line client

The project has separate pnpm packages and lockfiles at the repository root, in `backend`, and in `frontend`. Install dependencies in each directory as described below.

## Environment configuration

Create `backend/.env`:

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
```

Create `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:3000/api
```

Use the credentials for your local PostgreSQL installation. Set `JWT_SECRET` to a long, random value. `COOKIE_SECURE=false` is for local HTTP development; use HTTPS and secure cookies when deploying. Do not commit either `.env` file.

## Create and seed the database

From the repository root, create a database using a PostgreSQL account allowed to create databases:

```powershell
psql -U postgres -c "CREATE DATABASE comp3421_project_db;"
psql -U postgres -d comp3421_project_db -f database/schema.sql
psql -U postgres -d comp3421_project_db -f database/data.sql
```

If your PostgreSQL account or database name differs, update the commands and the matching `DB_*` values in `backend/.env`. The schema and seed scripts are intended for a fresh database; to reset local data, drop and recreate the database before running them again.

## Install and run

From the repository root:

```powershell
pnpm install
```

Install the backend and frontend dependencies in separate terminals:

```powershell
cd backend
pnpm install
```

```powershell
cd frontend
pnpm install
```

After creating the environment files and database, start both services from the repository root:

```powershell
pnpm run dev
```

The frontend is served at <http://localhost:5173> and the API at <http://localhost:3000>. Check the backend and database connection at <http://localhost:3000/api/health>. Alternatively, run `pnpm run dev` from `backend` and `frontend` in separate terminals.

## Seeded test accounts

The seed file creates the following accounts. You can sign in using either the username or email address:

| Role | Username | Email |
|---|---|---|
| Admin | `admin` | `admin_user@example.com` |
| Customer | `alice` | `alice@gmail.com` |
| Customer | `bob` | `bob@gmail.com` |
| Customer | `charlie` | `charlie@gmail.com` |
| Customer | `david` | `david@gmail.com` |

The seed file stores bcrypt password hashes, not plaintext passwords, and does not document the corresponding passwords. Do not assume a password for these accounts. To create a usable local admin account, register a new account through the app, then promote that account in your **local development database only**:

```sql
UPDATE users SET role = 'admin' WHERE username = 'your_registered_username';
```

## Checks

From `frontend`, run:

```powershell
pnpm run type-check
pnpm run lint
pnpm run build
```

The backend package defines `pnpm run lint`. Its `pnpm test` script is currently a placeholder and exits with an error; no automated backend test suite is configured.

## Limitations

- Seeded account passwords are not provided; use accounts only if you already know their passwords, or create a local account as described above.
- The backend automated test script is a placeholder, so the repository does not currently provide automated API or database tests.
- The database uses a simple `payment_status` field; no external payment provider is configured.
- The instructions above describe local development, not a production deployment. Configure production secrets, HTTPS, secure cookies, and database access separately before deploying.
