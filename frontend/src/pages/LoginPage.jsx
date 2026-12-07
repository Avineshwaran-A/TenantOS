import { useId, useState } from 'react';
import { useTenant } from '../tenant/TenantContext';
import TenantMark from '../components/TenantMark';
import { signIn } from '../lib/auth';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = 'Enter your work email.';
  else if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Enter your password.';
  return errors;
}

export default function LoginPage() {
  const { tenant } = useTenant();
  const ids = { email: useId(), password: useId(), remember: useId(), form: useId() };
  const [form, setForm] = useState({ email: '', password: '', remember: false });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    if (fieldErrors[key]) setFieldErrors((fe) => ({ ...fe, [key]: undefined }));
  };

  async function onSubmit(e) {
    e.preventDefault();
    setFormError('');
    const errors = validate(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    setSubmitting(true);
    try {
      await signIn({ tenantSlug: tenant.slug, email: form.email.trim(), password: form.password, remember: form.remember });
    } catch (err) {
      setFormError(err.message || 'Sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const details = tenant.companyDetails || {};
  const inputBase =
    'block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-4 focus:ring-[var(--brand-ring)] focus:border-[var(--brand)] disabled:bg-slate-50';

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Brand panel (desktop) */}
      <aside className="relative hidden overflow-hidden bg-[var(--brand-strong)] lg:flex lg:flex-col lg:justify-between lg:p-12 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{ backgroundImage: 'linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)', backgroundSize: '40px 40px' }}
          aria-hidden="true"
        />
        <div className="relative flex items-center gap-3">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-white/15 font-semibold ring-1 ring-white/25">
            {tenant.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
          </span>
          <span className="text-lg font-semibold tracking-tight">{tenant.name}</span>
        </div>
        <div className="relative max-w-md">
          <p className="text-3xl font-semibold leading-tight tracking-tight">Your {tenant.name} workspace.</p>
          {details.industry && <p className="mt-4 text-base text-white/75">{details.industry}</p>}
        </div>
        <p className="relative text-sm text-white/60">Powered by TenantOS</p>
      </aside>

      {/* Form */}
      <main className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="lg:hidden">
            <TenantMark name={tenant.name} size="lg" />
          </div>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-slate-900 lg:mt-0">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to <span className="font-medium text-slate-900">{tenant.name}</span>
          </p>

          {formError && (
            <div role="alert" className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {formError}
            </div>
          )}

          <form id={ids.form} className="mt-8 space-y-5" onSubmit={onSubmit} noValidate>
            <div>
              <label htmlFor={ids.email} className="block text-sm font-medium text-slate-700">Work email</label>
              <input
                id={ids.email} name="email" type="email" autoComplete="username" inputMode="email"
                placeholder="you@company.com" value={form.email} onChange={update('email')} disabled={submitting}
                aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? `${ids.email}-err` : undefined}
                className={`${inputBase} mt-1.5 ${fieldErrors.email ? 'border-red-400' : 'border-slate-300'}`}
              />
              {fieldErrors.email && <p id={`${ids.email}-err`} className="mt-1.5 text-sm text-red-600">{fieldErrors.email}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor={ids.password} className="block text-sm font-medium text-slate-700">Password</label>
                <a
                  href="#forgot-password" onClick={(e) => { e.preventDefault(); setFormError('Password reset isn’t available yet. Contact your workspace administrator.'); }}
                  className="text-sm font-medium text-[var(--brand)] rounded hover:text-[var(--brand-strong)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative mt-1.5">
                <input
                  id={ids.password} name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password"
                  value={form.password} onChange={update('password')} disabled={submitting}
                  aria-invalid={Boolean(fieldErrors.password)} aria-describedby={fieldErrors.password ? `${ids.password}-err` : undefined}
                  className={`${inputBase} pr-16 ${fieldErrors.password ? 'border-red-400' : 'border-slate-300'}`}
                />
                <button
                  type="button" onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} aria-controls={ids.password}
                  className="absolute inset-y-0 right-0 my-1 mr-1 rounded-md px-3 text-xs font-medium text-slate-600 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {fieldErrors.password && <p id={`${ids.password}-err`} className="mt-1.5 text-sm text-red-600">{fieldErrors.password}</p>}
            </div>

            <div className="flex items-center gap-2">
              <input
                id={ids.remember} type="checkbox" checked={form.remember} onChange={update('remember')} disabled={submitting}
                className="size-4 rounded border-slate-300 accent-[var(--brand)]"
              />
              <label htmlFor={ids.remember} className="text-sm text-slate-700">Remember me</label>
            </div>

            <button
              type="submit" disabled={submitting} aria-busy={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--brand-strong)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--brand-ring)] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="mt-10 text-xs text-slate-500">
            Having trouble?{' '}
            {details.email ? (
              <a href={`mailto:${details.email}`} className="font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900">Contact your administrator</a>
            ) : 'Contact your administrator.'}
          </p>
        </div>
      </main>
    </div>
  );
}
