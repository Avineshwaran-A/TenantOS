// Mirrors the backend's slug rule (a single DNS label).
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])$/;

/**
 * Extract the tenant slug from window.location.host.
 *   "company-a.localhost:5173" -> { slug: "company-a" }
 *   "localhost:5173"           -> { slug: null, reason: "no-subdomain" }
 *   "a.b.localhost"            -> { slug: null, reason: "invalid" }
 */
export function extractTenantSlug(host, baseDomain) {
  const hostname = String(host || '').toLowerCase().replace(/:\d+$/, '');
  const base = String(baseDomain || '').toLowerCase();
  if (!hostname || hostname === base) return { slug: null, reason: 'no-subdomain' };
  const suffix = `.${base}`;
  if (!hostname.endsWith(suffix)) return { slug: null, reason: 'no-subdomain' };
  const sub = hostname.slice(0, -suffix.length);
  if (!SLUG_RE.test(sub)) return { slug: null, reason: 'invalid' };
  return { slug: sub, reason: null };
}

export function isValidSlug(s) {
  return SLUG_RE.test(String(s || ''));
}
