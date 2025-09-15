import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

type Role = 'admin' | 'mentor' | 'mentee';

interface RequireRoleProps {
  role?: Role;                // single role
  roles?: Role[];             // allowed roles
  children: ReactNode;
  redirectTo?: string;
}

const RequireRole = ({ role, roles, children, redirectTo = '/' }: RequireRoleProps) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  const allowed = roles ?? (role ? [role] : []);

  if (loading) return null; // or a spinner

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowed.length && !allowed.includes(user.role as Role)) {
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
};

export default RequireRole;
