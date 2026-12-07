import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../lib/api';
import { TENANT_BASE_DOMAIN } from '../lib/config';
import { extractTenantSlug } from './slug';
import { applyBranding } from './branding';

const TenantContext = createContext(null);

const ERROR_KIND = {
  TENANT_NOT_FOUND: 'not-found',
  TENANT_INACTIVE: 'inactive',
  TENANT_INVALID: 'invalid',
  TENANT_REQUIRED: 'invalid',
};

/**
 * Resolves the tenant once, from the hostname, before any tenant UI renders.
 * status: 'loading' | 'none' (bare domain) | 'ready' | 'error'
 */
export function TenantProvider({ children, host = window.location.host }) {
  const detected = useMemo(() => extractTenantSlug(host, TENANT_BASE_DOMAIN), [host]);
  const [state, setState] = useState(() =>
    detected.slug ? { status: 'loading' }
      : detected.reason === 'invalid' ? { status: 'error', error: 'invalid' }
      : { status: 'none' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!detected.slug) return undefined;
    const ac = new AbortController();
    setState({ status: 'loading' });
    apiRequest('/api/tenant', { tenantSlug: detected.slug, signal: ac.signal })
      .then((tenant) => {
        // Defence in depth: the backend must answer for the slug we asked about.
        if (tenant?.slug !== detected.slug) throw Object.assign(new Error('mismatch'), { code: 'TENANT_INVALID' });
        setState({ status: 'ready', tenant });
      })
      .catch((err) => {
        if (ac.signal.aborted) return;
        setState({ status: 'error', error: ERROR_KIND[err.code] || 'unavailable' });
      });
    return () => ac.abort();
  }, [detected.slug, attempt]);

  useEffect(() => {
    applyBranding(state.status === 'ready' ? state.tenant : null);
    document.title = state.status === 'ready' ? `Sign in · ${state.tenant.name}` : 'TenantOS';
  }, [state]);

  const value = useMemo(
    () => ({ ...state, slug: detected.slug, retry: () => setAttempt((n) => n + 1) }),
    [state, detected.slug]
  );
  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>;
}

export function useTenant() {
  const ctx = useContext(TenantContext);
  if (!ctx) throw new Error('useTenant must be used inside <TenantProvider>');
  return ctx;
}
