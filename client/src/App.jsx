import { Navigate, Route, Routes } from 'react-router-dom';
import { GuestRoute, ProtectedRoute } from './components/ProtectedRoute';
import MainLayout from './layout/MainLayout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Tickets from './pages/Tickets';
import Profile from './pages/Profile';
import Users from './pages/Users';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/tickets" element={<Tickets />} />
          <Route path="/tickets/:id" element={<Tickets />} />
          <Route path="/profile" element={<Profile />} />
          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="/admin/users" element={<Users />} />
          </Route>
        </Route>
      </Route>

      {/* Old Spring/React URLs */}
      <Route path="/Login" element={<Navigate to="/login" replace />} />
      <Route path="/Register" element={<Navigate to="/register" replace />} />
      <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
      <Route path="/admin/tickets" element={<Navigate to="/tickets" replace />} />
      <Route path="/admin/profile" element={<Navigate to="/profile" replace />} />
      <Route path="/user" element={<Navigate to="/dashboard" replace />} />
      <Route path="/user/tickets" element={<Navigate to="/tickets" replace />} />
      <Route path="/user/profile" element={<Navigate to="/profile" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
