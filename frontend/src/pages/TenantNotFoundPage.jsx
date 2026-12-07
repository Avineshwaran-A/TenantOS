import { Navigate } from 'react-router-dom';
import { useTenant } from '../tenant/TenantContext';
import CenteredCard from '../components/CenteredCard';
import FullPageSpinner from '../components/FullPageSpinner';
import { rootUrl } from '../lib/urls';

const COPY = {
  'not-found': { title: 'Workspace not found', body: 'We couldn’t find a workspace at this address. Check the URL or ask your administrator for the correct link.' },
  inactive: { title: 'Workspace unavailable', body: 'This workspace is currently inactive. Please contact your administrator.' },
  invalid: { title: 'Invalid workspace address', body: 'This address isn’t a valid workspace URL.' },
  unavailable: { title: 'Service unavailable', body: 'We couldn’t reach TenantOS right now. Please try again in a moment.' },
};

export default function TenantNotFoundPage() {
  const t = useTenant();
  if (t.status === 'loading') return <FullPageSpinner />;
  if (t.status === 'ready') return <Navigate to="/login" replace />;
  if (t.status === 'none') return <Navigate to="/" replace />;

  const copy = COPY[t.error] || COPY['not-found'];
  return (
    <CenteredCard>
      <div className="flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-500" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 8v4m0 4h.01" /></svg>
      </div>
      <h1 className="mt-5 text-xl font-semibold tracking-tight">{copy.title}</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">{copy.body}</p>
      {t.slug && <p className="mt-4 rounded-md bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600">{t.slug}</p>}
      <div className="mt-6 flex gap-3">
        {t.error === 'unavailable' && (
          <button onClick={t.retry} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-300">Try again</button>
        )}
        <a href={rootUrl()} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-200">Find your workspace</a>
      </div>
    </CenteredCard>
  );
}
