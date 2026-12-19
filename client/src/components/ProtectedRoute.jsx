import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './ui';

export function ProtectedRoute({ role }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="h-screen bg-slate-50 dark:bg-slate-950"><PageLoader /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (role && user.role !== role) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

/** Login / register pages: bounce signed-in users straight to the app. */
export function GuestRoute() {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-screen bg-slate-50 dark:bg-slate-950"><PageLoader /></div>;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
