import { apiRequest } from './api';

/**
 * POST /api/companies/register (platform-level, no tenant header).
 * Body fields match the backend contract exactly; confirmPassword is never sent.
 */
export function registerCompany({ companyName, slug, adminName, adminEmail, password }, { signal } = {}) {
  return apiRequest('/api/companies/register', {
    method: 'POST',
    body: { companyName, slug, adminName, adminEmail, password },
    signal,
    timeoutMs: 30000, // provisioning creates a database; allow longer than normal calls
  });
}
