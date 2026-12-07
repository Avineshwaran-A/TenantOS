# Database Structure

## `tenantos_master.tenants` (existing, read-only for this service)
```js
{
  _id, name, slug,            // slug: DNS label, e.g. "company-a"
  status,                     // "active" is required; anything else is rejected
  dbName,                     // must be "tenant_<slug>"
  branding: { primaryColor },
  companyDetails: { industry, email, phone, address, website },
  subscription: { plan, maxUsers }
}
```
Current tenants are `company-a → tenant_company-a` and `company-b → tenant_company-b`.
Recommended (not applied): `db.tenants.createIndex({ slug: 1 }, { unique: true })`.

## Tenant database `tenant_<slug>`, collection `users`
```js
{ _id, name, email /* lowercased, unique within the tenant */, status: "active"|"inactive", createdAt, updatedAt }
```
MongoDB creates a tenant database when the first user is inserted. The service creates the unique `email`
index in each tenant database.

## Test databases
`tenantos_test_master` and `tenant_test-*` are created and dropped by `npm test`.
