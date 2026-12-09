import { API_BASE_URL } from './config';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = Array.isArray(details) ? details : [];
  }
}

/**
 * Small fetch wrapper. Every call is scoped to a tenant via X-Tenant-Slug
 * (accepted by the backend in development only; in production the backend
 * derives the tenant from the Host header and ignores this header).
 */
export async function apiRequest(path, { tenantSlug, method = 'GET', body, signal, timeoutMs = 8000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException('Timeout', 'TimeoutError')), timeoutMs);
  if (signal) signal.addEventListener('abort', () => controller.abort(signal.reason), { once: true });

  const headers = { Accept: 'application/json' };
  if (tenantSlug) headers['X-Tenant-Slug'] = tenantSlug;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
      credentials: 'omit',
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ApiError(0, 'NETWORK_ERROR', 'Unable to reach the TenantOS service.');
  } finally {
    clearTimeout(timer);
  }

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.success) {
    throw new ApiError(res.status, payload?.error?.code || 'UNKNOWN_ERROR', payload?.error?.message || 'Request failed', payload?.error?.details);
  }
  return payload.data;
}
