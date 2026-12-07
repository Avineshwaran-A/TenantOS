import { initials } from '../tenant/branding';

export default function TenantMark({ name, size = 'md' }) {
  const dims = size === 'lg' ? 'size-12 text-lg' : 'size-10 text-base';
  return (
    <span
      className={`${dims} inline-flex shrink-0 items-center justify-center rounded-xl bg-[var(--brand)] font-semibold tracking-tight text-white shadow-sm`}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
