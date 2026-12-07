import { ApiError } from './api';

/**
 * Authentication placeholder. The backend has no login endpoint yet
 * (planned: POST /api/auth/login returning a JWT bound to the tenant id).
 * This intentionally fails so the UI never pretends a user is signed in.
 */
export async function signIn(/* { tenantSlug, email, password, remember } */) {
  await new Promise((r) => setTimeout(r, 500));
  throw new ApiError(501, 'AUTH_NOT_AVAILABLE', 'Sign-in isn’t available yet. Authentication is coming in the next release.');
}
