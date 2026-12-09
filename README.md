# TenantOS

A multi-tenant B2B SaaS platform. One codebase serves many companies, and each company gets:

- **its own address**: `company-a.yourdomain.com`
- **its own database**: data is physically separated per tenant
- **its own branding**: name and colours are loaded from the database

> **Status:** Tenant identification, per-tenant database routing, a branded login UI and company
> self-registration (each company automatically gets its own database) are done.
> Authentication (JWT) is the next milestone, so the login form does not sign anyone in yet.

## How it works

```
 Browser: company-a.localhost:5173
        │  1. frontend reads "company-a" from the hostname
        ▼
 React (Vite) ── GET /api/tenant  (X-Tenant-Slug: company-a) ──▶ Express API :4000
                                                                   │ 2. look up slug in tenantos_master.tenants
                                                                   │ 3. reject if unknown (404) or inactive (403)
                                                                   │ 4. route to that tenant's DB: tenant_company-a
 ◀── tenant name + branding ───────────────────────────────────────┘
        │  5. page renders in the tenant's colours
```

Company A cannot reach Company B's data. Every query runs against the database that was resolved from the
master record, never against a database name supplied by the client.

## Repository layout

```
TenantOS/
├── backend/     Express + MongoDB API          → backend/README.md
│   ├── src/     config, db connections, tenant resolver, middleware, models, routes
│   ├── tests/   Jest + Supertest (tenancy, isolation, validation, CORS)
│   └── docs/    architecture, API reference, database structure
├── frontend/    React + Vite + Tailwind UI     → frontend/README.md
│   └── src/     tenant detection, pages, components, API client
├── scripts/     setup.mjs: one-command local setup (npm run setup)
├── package.json convenience scripts for both apps (no dependencies)
└── .nvmrc       Node 22
```

The backend and frontend are independent apps. Each has its own `package.json`, `node_modules` and `.env`.

## Quick start

**You need:**
- [Node.js](https://nodejs.org) 20 or newer
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) running locally on port
  27017, or a MongoDB Atlas cluster (see [Using MongoDB Atlas](#using-mongodb-atlas))

```bash
git clone https://github.com/Avineshwaran-A/TenantOS.git
cd TenantOS
npm run setup
```

`npm run setup`:
- creates `backend/.env` and `frontend/.env` from the examples; existing files are never overwritten
- installs both apps' dependencies
- checks that MongoDB is reachable

A new `backend/.env` points at your **local** MongoDB, with company registration enabled.

Start each app in its own terminal:

```bash
npm run dev:backend     # API on http://localhost:4000
```
```bash
npm run dev:frontend    # UI on http://localhost:5173
```

**Try it:**
1. Open **http://localhost:5173/register** and create a company, for example *Acme Technologies* with the
   workspace address `acme`.
2. Click **Continue to workspace**. This opens `http://acme.localhost:5173`, the company's own login page.
3. Register a second company. Each one gets its own database (`tenant_acme`, …) and can't see the other's data.

| URL | Shows |
|---|---|
| http://localhost:5173 | "Find your workspace", plus a link to create a company |
| http://localhost:5173/register | Company registration |
| http://&lt;slug&gt;.localhost:5173 | That company's login page |
| http://unknown.localhost:5173 | "Workspace not found" |

Browsers resolve `*.localhost` to your own machine, so you don't need to edit `/etc/hosts`.
Sign-in itself isn't implemented yet; the login page is UI only.

**Troubleshooting:**
- `EADDRINUSE :4000` or "Found another Vite dev process": the app is already running in another terminal.
  Stop it with Ctrl-C.
- The backend exits with "Unable to connect to MongoDB": start MongoDB, or fix `MONGO_URI` in `backend/.env`.
- Registration says "currently closed": set `ALLOW_TENANT_PROVISIONING=true` in `backend/.env` and restart
  the backend.

## Using MongoDB Atlas
Put your own Atlas connection string in `backend/.env` as `MONGO_URI`, and allow your IP under
Atlas → Network Access. Full steps are in [backend/docs/MONGODB_ATLAS.md](backend/docs/MONGODB_ATLAS.md).
**Never commit `.env` and never share your connection string.** Everyone who runs TenantOS should use their
own database, or their own Atlas database user.

## Tests

```bash
npm test     # backend (Jest) and frontend (Vitest)
```

Backend tests create throwaway `tenantos_test_*` databases and drop them afterwards. One suite reads the
real `tenantos_master` without writing to it.

## Configuration

Each app has an `.env.example` that lists every setting with a comment. The ones that matter most:

| App | Variable | Purpose |
|---|---|---|
| backend | `MONGO_URI`, `MASTER_DB_NAME` | MongoDB connection and the master database |
| backend | `CORS_ORIGINS` | Exact frontend origins allowed to call the API |
| backend | `ALLOW_TENANT_PROVISIONING` | Allow company registration, which creates databases (`true` or `false`) |
| backend | `ALLOW_DEV_TENANT_HEADER` | Dev only: accept the `X-Tenant-Slug` header (ignored in production) |
| frontend | `VITE_API_BASE_URL` | Backend URL |
| frontend | `VITE_TENANT_BASE_DOMAIN` | Domain that tenant subdomains sit under (`localhost` in dev) |

Real `.env` files are git-ignored. Never commit them.

## Documentation

- [Backend architecture and security notes](backend/docs/ARCHITECTURE.md)
- [API reference](backend/docs/API.md)
- [Database structure](backend/docs/DATABASE.md)
- [Company registration and provisioning](backend/docs/PROVISIONING.md)
- [Connecting to MongoDB Atlas](backend/docs/MONGODB_ATLAS.md)
- [Frontend guide](frontend/README.md)

## Roadmap

1. ~~Tenant identification and database routing~~
2. ~~Tenant-branded login UI~~
3. ~~Company registration with automatic tenant database provisioning~~
4. Authentication: sign-in for tenant users, JWT bound to the tenant
5. Dynamic roles and permissions (RBAC)
6. White-label customization
