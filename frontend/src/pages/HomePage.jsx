import { useId, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useTenant } from '../tenant/TenantContext';
import CenteredCard from '../components/CenteredCard';
import FullPageSpinner from '../components/FullPageSpinner';
import { isValidSlug } from '../tenant/slug';
import { tenantLoginUrl } from '../lib/urls';
import { TENANT_BASE_DOMAIN } from '../lib/config';

/**
 * "/" — on a tenant subdomain, forwards to /login once validated.
 * On the bare domain, shows workspace discovery: the user types their
 * workspace address (no tenant list is fetched or exposed).
 */
export default function HomePage() {
  const t = useTenant();
  const inputId = useId();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  if (t.status === 'loading') return <FullPageSpinner label="Loading workspace" />;
  if (t.status === 'ready') return <Navigate to="/login" replace />;
  if (t.status === 'error') return <Navigate to="/tenant-not-found" replace />;

  const onSubmit = (e) => {
    e.preventDefault();
    const slug = value.trim().toLowerCase();
    if (!isValidSlug(slug)) {
      setError('Use lowercase letters, numbers and hyphens, e.g. acme-corp.');
      return;
    }
    window.location.assign(tenantLoginUrl(slug));
  };

  return (
    <CenteredCard>
      <p className="text-sm font-semibold tracking-tight text-slate-900">TenantOS</p>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">Find your workspace</h1>
      <p className="mt-2 text-sm text-slate-600">Enter your company’s workspace address to continue to sign in.</p>
      <form className="mt-6" onSubmit={onSubmit} noValidate>
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">Workspace address</label>
        <div className={`mt-1.5 flex rounded-lg border bg-white shadow-xs focus-within:ring-4 focus-within:ring-slate-200 ${error ? 'border-red-400' : 'border-slate-300 focus-within:border-slate-500'}`}>
          <input
            id={inputId} value={value} onChange={(e) => { setValue(e.target.value); setError(''); }}
            placeholder="your-company" autoCapitalize="none" autoCorrect="off" spellCheck="false"
            aria-invalid={Boolean(error)} aria-describedby={error ? `${inputId}-err` : undefined}
            className="min-w-0 flex-1 rounded-l-lg bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
          />
          <span className="flex items-center rounded-r-lg border-l border-slate-200 bg-slate-50 px-3 text-sm text-slate-500">.{TENANT_BASE_DOMAIN}</span>
        </div>
        {error && <p id={`${inputId}-err`} className="mt-1.5 text-sm text-red-600">{error}</p>}
        <button type="submit" className="mt-5 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-300">
          Continue
        </button>
      </form>
      <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
        New to TenantOS?{' '}
        <Link to="/register" className="font-medium text-slate-900 underline underline-offset-2 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 rounded">
          Create a company account
        </Link>
      </p>
    </CenteredCard>
  );
}
