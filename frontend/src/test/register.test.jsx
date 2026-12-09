import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TenantProvider } from '../tenant/TenantContext';
import App from '../App';
import { validateRegistration } from '../lib/registrationRules';

const respond = (status, payload) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(payload) });
const fail = (status, code, details) => respond(status, { success: false, error: { code, message: code, details } });

const VALID = {
  'Company name': 'Acme Technologies',
  'Workspace address': 'acme',
  'Full name': 'John Smith',
  'Work email': 'admin@acme.com',
  Password: 'StrongPassword123!',
  'Confirm password': 'StrongPassword123!',
};

function renderRegister(host = 'localhost:5173') {
  return render(
    <TenantProvider host={host}>
      <MemoryRouter initialEntries={['/register']}><App /></MemoryRouter>
    </TenantProvider>
  );
}
function fill(values = VALID) {
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(label, { selector: 'input' }), { target: { value } });
  }
}
const submit = () => fireEvent.click(screen.getByRole('button', { name: /create company account/i }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('workspace discovery', () => {
  test('links to registration and still offers the slug form', async () => {
    render(<TenantProvider host="localhost:5173"><MemoryRouter><App /></MemoryRouter></TenantProvider>);
    expect(await screen.findByText('Find your workspace')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create a company account' })).toHaveAttribute('href', '/register');
    expect(screen.getByLabelText('Workspace address')).toBeInTheDocument();
  });
});

describe('registration form', () => {
  test('suggests a slug from the company name and previews the workspace host', () => {
    renderRegister();
    fireEvent.change(screen.getByLabelText('Company name'), { target: { value: 'Acme Technologies!' } });
    expect(screen.getByLabelText('Workspace address')).toHaveValue('acme-technologies');
    expect(screen.getByText(/acme-technologies\.localhost/)).toBeInTheDocument();
  });

  test('shows field errors and does not call the API when invalid', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderRegister();
    fill({ ...VALID, 'Work email': 'nope', 'Workspace address': 'a--b', Password: 'weakpassword', 'Confirm password': 'other' });
    submit();
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText(/single hyphens/)).toBeInTheDocument();
    expect(screen.getByText(/at least 3 of/)).toBeInTheDocument();
    expect(screen.getByText('Passwords don’t match.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('sends exactly the backend contract (no confirmPassword, no tenant header) and shows the real result', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(() => respond(201, {
      success: true,
      data: { tenant: { id: '1', name: 'Acme Technologies', slug: 'acme', status: 'active' }, owner: { id: '2', name: 'John Smith', email: 'admin@acme.com', role: 'owner' } },
    }));
    renderRegister();
    fill();
    submit();
    expect(await screen.findByText('Workspace created')).toBeInTheDocument();
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/companies\/register$/);
    expect(opts.method).toBe('POST');
    expect(JSON.parse(opts.body)).toEqual({ companyName: 'Acme Technologies', slug: 'acme', adminName: 'John Smith', adminEmail: 'admin@acme.com', password: 'StrongPassword123!' });
    expect(opts.headers['X-Tenant-Slug']).toBeUndefined();
    expect(screen.getByText(/^acme\.localhost(:\d+)?$/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Continue to workspace' }).getAttribute('href')).toMatch(/^http:\/\/acme\.localhost(:\d+)?\/login$/);
  });

  test('prevents duplicate submissions while a request is in flight', async () => {
    let resolve;
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise((r) => { resolve = r; }));
    renderRegister();
    fill();
    const form = screen.getByRole('button', { name: /create company account/i }).closest('form');
    fireEvent.submit(form);
    fireEvent.submit(form); // second submit in the same tick, before React re-renders
    expect(await screen.findByRole('button', { name: /creating workspace/i })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolve({ ok: false, status: 500, json: () => Promise.resolve({ success: false, error: { code: 'PROVISIONING_FAILED' } }) });
    expect(await screen.findByRole('alert')).toHaveTextContent('Nothing was saved');
  });

  test.each([
    ['SLUG_TAKEN', 409, 'already taken'],
    ['SLUG_RESERVED', 400, 'reserved'],
  ])('%s is shown on the slug field', async (code, status, text) => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => fail(status, code));
    renderRegister();
    fill();
    submit();
    expect(await screen.findByText(new RegExp(text))).toBeInTheDocument();
    expect(screen.getByLabelText('Workspace address')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText('Workspace created')).toBeNull();
  });

  test('backend validation details map to their fields', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => fail(400, 'VALIDATION_ERROR', [{ field: 'adminEmail', message: 'A valid adminEmail is required' }]));
    renderRegister();
    fill();
    submit();
    expect(await screen.findByText('A valid adminEmail is required')).toBeInTheDocument();
  });

  test.each([
    ['PROVISIONING_DISABLED', 503, 'currently closed'],
    ['PROVISIONING_FAILED', 500, 'Nothing was saved'],
  ])('%s shows a form message, not success', async (code, status, text) => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => fail(status, code));
    renderRegister();
    fill();
    submit();
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(screen.queryByText('Workspace created')).toBeNull();
  });

  test('network failure shows a connection message', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.reject(new TypeError('Failed to fetch')));
    renderRegister();
    fill();
    submit();
    expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t reach TenantOS');
  });

  test('never logs passwords', async () => {
    const logs = ['log', 'info', 'warn', 'error', 'debug'].map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => fail(500, 'PROVISIONING_FAILED'));
    renderRegister();
    fill();
    submit();
    await screen.findByRole('alert');
    for (const spy of logs) expect(JSON.stringify(spy.mock.calls)).not.toContain('StrongPassword123!');
  });

  test('on a tenant subdomain it points to the main site instead', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => respond(200, { success: true, data: { slug: 'company-a', name: 'Company A', status: 'active', branding: {} } }));
    renderRegister('company-a.localhost:5173');
    expect((await screen.findByRole('link', { name: 'Go to registration' })).getAttribute('href')).toMatch(/^http:\/\/localhost(:\d+)?\/register$/);
    expect(screen.queryByLabelText('Company name')).toBeNull();
  });
});

describe('client rules mirror the backend', () => {
  const base = { companyName: 'Acme', slug: 'acme', adminName: 'A', adminEmail: 'a@acme.com', password: 'StrongPassword123!', confirmPassword: 'StrongPassword123!' };
  test('valid input has no errors', () => expect(validateRegistration(base)).toEqual({}));
  test.each([['ab'], ['-x-'], ['a_b'], ['a'.repeat(41)]])('slug %s is rejected', (slug) => expect(validateRegistration({ ...base, slug }).slug).toBeTruthy());
  test('slug is normalised before checking', () => expect(validateRegistration({ ...base, slug: '  ACME ' })).toEqual({}));
});
