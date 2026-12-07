import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TenantProvider } from '../tenant/TenantContext';
import App from '../App';

const ok = (data) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ success: true, data }) });
const fail = (status, code) => Promise.resolve({ ok: false, status, json: () => Promise.resolve({ success: false, error: { code, message: code } }) });

function renderAt(host, path = '/login') {
  return render(
    <TenantProvider host={host}>
      <MemoryRouter initialEntries={[path]}><App /></MemoryRouter>
    </TenantProvider>
  );
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('tenant routing', () => {
  test('sends X-Tenant-Slug from the hostname and renders branding from the API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      ok({ slug: 'acme', name: 'Acme Ltd', status: 'active', branding: { primaryColor: '#123456' } }));
    renderAt('acme.localhost:5173');
    expect(await screen.findByText('Welcome back')).toBeInTheDocument();
    expect(screen.getAllByText('Acme Ltd').length).toBeGreaterThan(0);
    expect(fetchMock.mock.calls[0][1].headers['X-Tenant-Slug']).toBe('acme');
    expect(document.documentElement.style.getPropertyValue('--brand')).toBe('#123456');
  });

  test('unknown tenant shows not-found and never the login form', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => fail(404, 'TENANT_NOT_FOUND'));
    renderAt('nope.localhost:5173');
    expect(await screen.findByText('Workspace not found')).toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).toBeNull();
  });

  test('inactive tenant is rejected', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => fail(403, 'TENANT_INACTIVE'));
    renderAt('sleepy.localhost:5173');
    expect(await screen.findByText('Workspace unavailable')).toBeInTheDocument();
  });

  test('backend down shows a retryable error', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.reject(new TypeError('Failed to fetch')));
    renderAt('acme.localhost:5173');
    expect(await screen.findByText('Service unavailable')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  test('bare localhost shows workspace discovery without calling the API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderAt('localhost:5173');
    expect(await screen.findByText('Find your workspace')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
