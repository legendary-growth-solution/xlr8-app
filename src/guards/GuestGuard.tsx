import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import LoadingScreen from 'src/components/loading-screen/LoadingScreen';
import { useAuth } from 'src/hooks/use-auth';
import { staffHome } from 'src/routes/staff-access';

export default function GuestGuard({ children }: { children: ReactNode }) {
  const { loading, user } = useAuth();
  if (loading) return <LoadingScreen />;
  return user ? <Navigate to={staffHome(user)} replace /> : <>{children}</>;
}
