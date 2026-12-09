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
  pages/                 HomePage (workspace discovery), RegisterPage, LoginPage, TenantNotFoundPage
  components/            small shared UI pieces
  lib/                   API client, config, URL helpers, auth placeholder
  test/                  unit and component tests
```

## Company registration (`/register`)
On the main domain (`http://localhost:5173`), "Find your workspace" links to **Create a company account**.
On a tenant subdomain, `/register` only links back to the main site.

| Field | Sent as | Client check (the backend re-checks everything) |
|---|---|---|
| Company name | `companyName` | 2–100 characters |
| Workspace address | `slug` | Lowercased; 3–40 of `a-z 0-9 -`, no `--`. Auto-suggested from the company name, with a live preview (`acme.localhost:5173`) |
| Full name | `adminName` | 1–100 characters |
| Work email | `adminEmail` | Valid email |
| Password | `password` | 12+ characters, 3 of: lowercase, uppercase, digit, symbol |
| Confirm password | *(not sent)* | Must match |

The form sends `POST {VITE_API_BASE_URL}/api/companies/register` (`src/lib/companies.js`) without a tenant
header. The client rules live in `src/lib/registrationRules.js`.

| Backend response | UI |
|---|---|
| `201` | "Workspace created", the workspace address and a **Continue to workspace** link. There's no automatic sign-in, because authentication isn't built yet. |
| `400 VALIDATION_ERROR` | `error.details` shown on the matching fields |
| `400 SLUG_RESERVED`, `409 SLUG_TAKEN`, `409 TENANT_DB_NOT_EMPTY` | Error on the workspace address field |
| `503 PROVISIONING_DISABLED` | "Registration is currently closed" |
| `500 PROVISIONING_FAILED`, or a network error or timeout | Retryable message. A success message is never shown. |

While a request is in flight the form is disabled and a second submit is ignored. Passwords are cleared from
state after success and are never logged.

### Testing registration locally
Registration is off by default (`ALLOW_TENANT_PROVISIONING=false`). To try it without touching your real
master database, or Atlas, run a second backend against a throwaway local master database:
```bash
cd backend
PORT=4100 MONGO_URI=mongodb://127.0.0.1:27017 MASTER_DB_NAME=tenantos_e2e_master ALLOW_TENANT_PROVISIONING=true \
  CORS_ORIGINS=http://localhost:5174 FRONTEND_DEV_PORT=5174 node src/server.js
```
```bash
cd frontend
VITE_API_BASE_URL=http://localhost:4100 npx vite --port 5174 --bypass-lock
```
Open `http://localhost:5174/register`, register a company, then open `http://<slug>.localhost:5174`.
Afterwards, drop `tenantos_e2e_master` and the `tenant_<slug>` databases you created.

Tenant names and colours always come from the backend; none are hardcoded here.
`src/lib/auth.js` is the placeholder where the JWT sign-in will be connected.
