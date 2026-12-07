const HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const FALLBACK = '#334155';

/** Only accept a plain hex colour from the API so nothing else reaches CSS. */
export function safeBrandColor(value) {
  return typeof value === 'string' && HEX_RE.test(value.trim()) ? value.trim() : FALLBACK;
}

export function applyBranding(tenant) {
  const root = document.documentElement;
  if (!tenant) {
    root.style.removeProperty('--brand');
    return;
  }
  root.style.setProperty('--brand', safeBrandColor(tenant.branding?.primaryColor));
}

export function initials(name) {
  return String(name || '?')
    .split(/\s+/).filter(Boolean).slice(0, 2)
    .map((w) => w[0].toUpperCase()).join('') || '?';
}
