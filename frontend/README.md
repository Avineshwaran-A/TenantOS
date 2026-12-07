# TenantOS Frontend

React 19 + Vite + React Router + Tailwind CSS. It shows a tenant-branded login page based on the subdomain.

## Setup
```bash
npm install
cp .env.example .env
npm run dev        # http://company-a.localhost:5173
```

| Script | Purpose |
|---|---|
| `npm run dev` | Start the Vite dev server on port 5173 (loopback only) |
| `npm run build` | Production build into `dist/` |
| `npm test` | Vitest + Testing Library |

## Structure
```
src/
  main.jsx, App.jsx      entry point and routes (/, /login, /tenant-not-found)
  tenant/                slug parsing, TenantProvider (calls GET /api/tenant), route guard, branding
  pages/                 HomePage (workspace discovery), LoginPage, TenantNotFoundPage
  components/            small shared UI pieces
  lib/                   API client, config, URL helpers, auth placeholder
  test/                  unit and component tests
```

Tenant names and colours always come from the backend; none are hardcoded here.
`src/lib/auth.js` is the placeholder where the JWT sign-in will be connected.
