import { Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import TenantNotFoundPage from './pages/TenantNotFoundPage';
import { RequireTenant } from './tenant/guards';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<RequireTenant><LoginPage /></RequireTenant>} />
      <Route path="/tenant-not-found" element={<TenantNotFoundPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
