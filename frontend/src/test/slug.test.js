import { describe, expect, test } from 'vitest';
import { extractTenantSlug } from '../tenant/slug';
import { safeBrandColor } from '../tenant/branding';

describe('extractTenantSlug', () => {
  test.each([
    ['company-a.localhost:5173', 'company-a'],
    ['company-b.localhost:5173', 'company-b'],
    ['COMPANY-A.LOCALHOST', 'company-a'],
  ])('%s -> %s', (host, slug) => expect(extractTenantSlug(host, 'localhost').slug).toBe(slug));

  test('bare localhost has no tenant', () => expect(extractTenantSlug('localhost:5173', 'localhost')).toEqual({ slug: null, reason: 'no-subdomain' }));
  test('nested subdomain is invalid', () => expect(extractTenantSlug('x.company-a.localhost:5173', 'localhost').reason).toBe('invalid'));
  test('foreign domain is ignored', () => expect(extractTenantSlug('company-a.evil.com', 'localhost').slug).toBeNull());
  test('production base domain', () => expect(extractTenantSlug('acme.tenantos.com', 'tenantos.com').slug).toBe('acme'));
});

describe('safeBrandColor', () => {
  test('accepts hex', () => expect(safeBrandColor('#2563EB')).toBe('#2563EB'));
  test('rejects CSS injection', () => expect(safeBrandColor('red; background:url(x)')).toBe('#334155'));
});
