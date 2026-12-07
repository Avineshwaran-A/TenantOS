# TenantOS

A multi-tenant B2B SaaS platform. One codebase serves many companies, and each company gets:

- **its own address**: `company-a.yourdomain.com`
- **its own database**: data is physically separated per tenant
- **its own branding**: name and colours are loaded from the database

> **Status:** Week 1. Tenant identification, per-tenant database routing and a branded login UI are done.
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
├── package.json convenience scripts for both apps (no dependencies)
└── .nvmrc       Node 22
```

The backend and frontend are independent apps. Each has its own `package.json`, `node_modules` and `.env`.

## Quick start

**Requirements:** Node.js 20 or newer, and MongoDB running at `mongodb://127.0.0.1:27017` with a
`tenantos_master.tenants` collection (see [database docs](backend/docs/DATABASE.md)).

```bash
git clone <your-repo-url> TenantOS && cd TenantOS
npm run install:all
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Start each app in its own terminal:

```bash
npm run dev:backend     # http://localhost:4000
```
```bash
npm run dev:frontend    # http://localhost:5173
```

Then open:

| URL | Shows |
|---|---|
| http://company-a.localhost:5173 | Company A login page (blue) |
| http://company-b.localhost:5173 | Company B login page (red) |
| http://localhost:5173 | "Find your workspace" page |
| http://unknown.localhost:5173 | "Workspace not found" page |

Browsers resolve `*.localhost` to your machine automatically, so you don't need to edit `/etc/hosts`.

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
| backend | `ALLOW_DEV_TENANT_HEADER` | Dev only: accept the `X-Tenant-Slug` header (ignored in production) |
| frontend | `VITE_API_BASE_URL` | Backend URL |
| frontend | `VITE_TENANT_BASE_DOMAIN` | Domain that tenant subdomains sit under (`localhost` in dev) |

Real `.env` files are git-ignored. Never commit them.

## Documentation

- [Backend architecture and security notes](backend/docs/ARCHITECTURE.md)
- [API reference](backend/docs/API.md)
- [Database structure](backend/docs/DATABASE.md)
- [Frontend guide](frontend/README.md)

## Roadmap

1. ~~Tenant identification and database routing~~
2. ~~Tenant-branded login UI~~
3. Authentication: per-tenant users, password hashing, JWT bound to the tenant
4. Dynamic roles and permissions (RBAC)
5. White-label customization
