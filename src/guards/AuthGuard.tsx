import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import LoadingScreen from 'src/components/loading-screen/LoadingScreen';
import { useAuth } from 'src/hooks/use-auth';
import ChangePasswordPage from 'src/pages/change-password';

export default function AuthGuard({ children }: { children: ReactNode }) {
  const { loading, isAuthenticated, user } = useAuth();
  if (loading) return <LoadingScreen />;
  if (user?.must_change_password) return <ChangePasswordPage />;
  return isAuthenticated ? <>{children}</> : <Navigate to="/auth" replace />;
}
