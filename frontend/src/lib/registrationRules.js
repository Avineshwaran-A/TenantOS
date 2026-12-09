// Client-side mirror of the backend rules (backend/src/utils/validators.js).
// The backend stays authoritative: it re-validates and also checks reserved/duplicate slugs.
export const SLUG_RE = /^[a-z0-9](?:[a-z0-9]|-(?!-)){1,38}[a-z0-9]$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const normalizeSlug = (s) => String(s || '').trim().toLowerCase();

export function passwordProblem(pw) {
  if (!pw) return 'Enter a password.';
  if (pw.length < 12) return 'Use at least 12 characters.';
  if (pw.length > 128) return 'Use at most 128 characters.';
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((re) => re.test(pw)).length;
  if (classes < 3) return 'Use at least 3 of: lowercase, uppercase, number, symbol.';
  return null;
}

export function validateRegistration(f) {
  const e = {};
  const name = f.companyName.trim();
  if (!name) e.companyName = 'Enter your company name.';
  else if (name.length < 2 || name.length > 100) e.companyName = 'Use 2–100 characters.';

  const slug = normalizeSlug(f.slug);
  if (!slug) e.slug = 'Choose a workspace address.';
  else if (!SLUG_RE.test(slug)) e.slug = 'Use 3–40 lowercase letters, numbers or single hyphens; start and end with a letter or number.';

  const admin = f.adminName.trim();
  if (!admin) e.adminName = 'Enter the administrator’s full name.';
  else if (admin.length > 100) e.adminName = 'Use at most 100 characters.';

  const email = f.adminEmail.trim();
  if (!email) e.adminEmail = 'Enter the administrator’s email.';
  else if (!EMAIL_RE.test(email) || email.length > 254) e.adminEmail = 'Enter a valid email address.';

  const pw = passwordProblem(f.password);
  if (pw) e.password = pw;
  if (!f.confirmPassword) e.confirmPassword = 'Confirm the password.';
  else if (f.confirmPassword !== f.password) e.confirmPassword = 'Passwords don’t match.';
  return e;
}
