'use strict';

// Slugs: lowercase alphanumerics and single hyphens, 2-63 chars (valid DNS label).
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])$/;
// Tenant DB names must follow the tenant_<slug> convention. Anything else
// (admin, local, config, tenantos_master, ...) is refused.
const DB_NAME_RE = /^tenant_[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])$/;

const isValidSlug = (s) => typeof s === 'string' && SLUG_RE.test(s);
const isValidTenantDbName = (n) => typeof n === 'string' && DB_NAME_RE.test(n);

module.exports = { isValidSlug, isValidTenantDbName };
