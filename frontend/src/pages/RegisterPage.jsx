import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTenant } from '../tenant/TenantContext';
import CenteredCard from '../components/CenteredCard';
import { registerCompany } from '../lib/companies';
import { normalizeSlug, validateRegistration } from '../lib/registrationRules';
import { rootUrl, tenantLoginUrl, workspaceHost } from '../lib/urls';

const FIELDS = ['companyName', 'slug', 'adminName', 'adminEmail', 'password'];
const EMPTY = { companyName: '', slug: '', adminName: '', adminEmail: '', password: '', confirmPassword: '' };

// Server error codes → where and how to show them.
const SLUG_ERRORS = {
  SLUG_TAKEN: 'This workspace address is already taken. Try another.',
  SLUG_RESERVED: 'This workspace address is reserved. Try another.',
  TENANT_DB_NOT_EMPTY: 'This workspace address can’t be used right now. Try another or contact support.',
};
const FORM_ERRORS = {
  PROVISIONING_DISABLED: 'New company registration is currently closed. Please try again later.',
  PROVISIONING_FAILED: 'We couldn’t finish creating your workspace. Nothing was saved — please try again.',
  NETWORK_ERROR: 'We couldn’t reach TenantOS. Check your connection and try again.',
};

const suggestSlug = (name) => normalizeSlug(name).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');

const inputCls = (err) =>
  `mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-4 focus:ring-slate-200 disabled:bg-slate-50 ${err ? 'border-red-400' : 'border-slate-300 focus:border-slate-500'}`;

function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error ? <p id={`${id}-err`} className="mt-1.5 text-sm text-red-600">{error}</p>
        : hint ? <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export default function RegisterPage() {
  const t = useTenant();
  const base = useId();
  const id = (k) => `${base}-${k}`;
  const [form, setForm] = useState(EMPTY);
  const [slugEdited, setSlugEdited] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const inFlight = useRef(false);

  // Registration belongs to the platform domain, not inside an existing workspace.
  if (t.slug) {
    return (
      <CenteredCard>
        <h1 className="text-xl font-semibold tracking-tight">Create a company account</h1>
        <p className="mt-2 text-sm text-slate-600">New companies are registered from the main TenantOS site.</p>
        <a href={`${rootUrl()}register`} className="mt-6 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">Go to registration</a>
      </CenteredCard>
    );
  }

  const set = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === 'companyName' && !slugEdited) next.slug = suggestSlug(value);
      return next;
    });
    if (key === 'slug') setSlugEdited(true);
    if (errors[key] || (key === 'companyName' && errors.slug && !slugEdited)) {
      setErrors((er) => ({ ...er, [key]: undefined, ...(key === 'companyName' && !slugEdited ? { slug: undefined } : {}) }));
    }
  };

  async function onSubmit(e) {
    e.preventDefault();
    if (inFlight.current) return; // guards double-clicks before React re-renders
    setFormError('');
    const v = validateRegistration(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    inFlight.current = true;
    setSubmitting(true);
    try {
      const data = await registerCompany({
        companyName: form.companyName.trim(),
        slug: normalizeSlug(form.slug),
        adminName: form.adminName.trim(),
        adminEmail: form.adminEmail.trim(),
        password: form.password,
      });
      setResult(data);
      setForm(EMPTY); // drop passwords from memory/state
    } catch (err) {
      if (SLUG_ERRORS[err.code]) setErrors({ slug: SLUG_ERRORS[err.code] });
      else if (err.code === 'VALIDATION_ERROR' && err.details?.length) {
        const fieldErrs = {};
        err.details.forEach((d) => { if (FIELDS.includes(d.field) && !fieldErrs[d.field]) fieldErrs[d.field] = d.message; });
        setErrors(fieldErrs);
        if (!Object.keys(fieldErrs).length) setFormError(err.message);
      } else setFormError(FORM_ERRORS[err.code] || 'Something went wrong. Please try again.');
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  if (result) {
    const slug = result.tenant.slug;
    return (
      <CenteredCard>
        <div className="flex size-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg>
        </div>
        <h1 className="mt-5 text-xl font-semibold tracking-tight" role="status">Workspace created</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          <span className="font-medium text-slate-900">{result.tenant.name}</span> is ready.
          {' '}<span className="font-medium text-slate-900">{result.owner.email}</span> is the workspace owner.
        </p>
        <dl className="mt-5 rounded-lg bg-slate-50 px-4 py-3 text-sm">
          <dt className="text-slate-500">Workspace address</dt>
          <dd className="mt-0.5 break-all font-mono text-slate-900">{workspaceHost(slug)}</dd>
        </dl>
        <a href={tenantLoginUrl(slug)} className="mt-6 flex w-full justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-300">
          Continue to workspace
        </a>
      </CenteredCard>
    );
  }

  const previewSlug = normalizeSlug(form.slug) || 'your-company';
  const describedBy = (k, hint) => (errors[k] ? `${id(k)}-err` : hint ? `${id(k)}-hint` : undefined);

  return (
    <main className="flex min-h-dvh items-start justify-center px-4 py-12 sm:items-center">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold tracking-tight text-slate-900">TenantOS</p>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">Create a company account</h1>
        <p className="mt-2 text-sm text-slate-600">Your company gets its own private workspace and database.</p>

        {formError && (
          <div role="alert" className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{formError}</div>
        )}

        <form className="mt-8 space-y-5" onSubmit={onSubmit} noValidate aria-busy={submitting}>
          <fieldset disabled={submitting} className="space-y-5">
            <legend className="sr-only">Company</legend>
            <Field id={id('companyName')} label="Company name" error={errors.companyName}>
              <input id={id('companyName')} value={form.companyName} onChange={set('companyName')} autoComplete="organization"
                placeholder="Acme Technologies" aria-invalid={Boolean(errors.companyName)} aria-describedby={describedBy('companyName')} className={inputCls(errors.companyName)} />
            </Field>

            <Field id={id('slug')} label="Workspace address" error={errors.slug} hint={<>Your workspace: <span className="font-mono text-slate-700">{workspaceHost(previewSlug)}</span></>}>
              <input id={id('slug')} value={form.slug} onChange={set('slug')} placeholder="acme" autoCapitalize="none" autoCorrect="off" spellCheck="false"
                aria-invalid={Boolean(errors.slug)} aria-describedby={describedBy('slug', true)} className={`${inputCls(errors.slug)} font-mono`} />
            </Field>
          </fieldset>

          <fieldset disabled={submitting} className="space-y-5 border-t border-slate-100 pt-5">
            <legend className="text-sm font-semibold text-slate-900">Administrator</legend>
            <Field id={id('adminName')} label="Full name" error={errors.adminName}>
              <input id={id('adminName')} value={form.adminName} onChange={set('adminName')} autoComplete="name" placeholder="John Smith"
                aria-invalid={Boolean(errors.adminName)} aria-describedby={describedBy('adminName')} className={inputCls(errors.adminName)} />
            </Field>
            <Field id={id('adminEmail')} label="Work email" error={errors.adminEmail}>
              <input id={id('adminEmail')} type="email" inputMode="email" value={form.adminEmail} onChange={set('adminEmail')} autoComplete="email" placeholder="admin@acme.com"
                aria-invalid={Boolean(errors.adminEmail)} aria-describedby={describedBy('adminEmail')} className={inputCls(errors.adminEmail)} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id={id('password')} label="Password" error={errors.password} hint="12+ characters, 3 of: a-z, A-Z, 0-9, symbol">
                <input id={id('password')} type={showPassword ? 'text' : 'password'} value={form.password} onChange={set('password')} autoComplete="new-password"
                  aria-invalid={Boolean(errors.password)} aria-describedby={describedBy('password', true)} className={inputCls(errors.password)} />
              </Field>
              <Field id={id('confirmPassword')} label="Confirm password" error={errors.confirmPassword}>
                <input id={id('confirmPassword')} type={showPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={set('confirmPassword')} autoComplete="new-password"
                  aria-invalid={Boolean(errors.confirmPassword)} aria-describedby={describedBy('confirmPassword')} className={inputCls(errors.confirmPassword)} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} className="size-4 rounded border-slate-300 accent-slate-900" />
              Show passwords
            </label>
          </fieldset>

          <button type="submit" disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-70">
            {submitting && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
            {submitting ? 'Creating workspace…' : 'Create company account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have a workspace? <Link to="/" className="font-medium text-slate-900 underline underline-offset-2 hover:text-slate-700">Find it</Link>
        </p>
      </div>
    </main>
  );
}
