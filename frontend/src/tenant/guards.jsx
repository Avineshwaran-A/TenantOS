import { Navigate } from 'react-router-dom';
import { useTenant } from './TenantContext';
import FullPageSpinner from '../components/FullPageSpinner';

/** Renders children only for a validated, active tenant. */
export function RequireTenant({ children }) {
  const t = useTenant();
  if (t.status === 'loading') return <FullPageSpinner label="Loading workspace" />;
  if (t.status === 'none') return <Navigate to="/" replace />;
  if (t.status === 'error') return <Navigate to="/tenant-not-found" replace />;
  return children;
}
