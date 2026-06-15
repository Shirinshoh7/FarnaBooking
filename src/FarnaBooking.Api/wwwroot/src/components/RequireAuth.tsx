import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore, type Role } from '../store/auth';

interface Props { roles?: Role[]; }

export function RequireAuth({ roles }: Props) {
  const { user } = useAuthStore();
  if (!user) return <Navigate to="/admin" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/admin" replace />;
  return <Outlet />;
}
