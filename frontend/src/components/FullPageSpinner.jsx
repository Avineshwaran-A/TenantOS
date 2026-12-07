export default function FullPageSpinner({ label = 'Loading' }) {
  return (
    <div className="flex min-h-dvh items-center justify-center" role="status" aria-live="polite">
      <span className="size-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700" aria-hidden="true" />
      <span className="sr-only">{label}…</span>
    </div>
  );
}
