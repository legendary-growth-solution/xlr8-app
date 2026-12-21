import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Outlet, useLocation, useRoutes } from 'react-router-dom';
import { useAuth } from 'src/hooks/use-auth';

import Box from '@mui/material/Box';
import LinearProgress, { linearProgressClasses } from '@mui/material/LinearProgress';

import AuthGuard from 'src/guards/AuthGuard';
import GuestGuard from 'src/guards/GuestGuard';
import { AuthLayout } from 'src/layouts/auth';
import { DashboardLayout } from 'src/layouts/dashboard';
import AuthPage from 'src/pages/auth';
import CartLapLogsPage from 'src/pages/cart-lap-logs';
import DiscountManagementPage from 'src/pages/discount-management';
import InventoryItemsPage from 'src/pages/inventory-items';
import InventoryLogsPage from 'src/pages/inventory-logs';
import PasswordHashPage from 'src/pages/password-hash';
import RegisterUserPage from 'src/pages/register-user';
import { varAlpha } from 'src/theme/styles';
import UserStatsPage from 'src/pages/user-stats';
import UserHistoryPage from 'src/pages/user-history';

import { canAccessPath, staffHome } from './staff-access';

// ----------------------------------------------------------------------

const StaffManagementPage = lazy(() => import('src/pages/staff-management'));

export const HomePage = lazy(() => import('src/pages/home'));
export const BlogPage = lazy(() => import('src/pages/blog'));
export const UserPage = lazy(() => import('src/pages/user'));
export const SignInPage = lazy(() => import('src/pages/sign-in'));
export const ProductsPage = lazy(() => import('src/pages/products'));
export const Page404 = lazy(() => import('src/pages/page-not-found'));
export const UserManagement = lazy(() => import('src/pages/user-management'));
export const UserCreate = lazy(() => import('src/pages/user-create'));
// export const SessionManagementPage = lazy(() => import('src/pages/session-management'));
export const SessionUserLaps = lazy(() => import('src/pages/session-user-laps'));
export const SessionLaps = lazy(() => import('src/pages/session-laps'));
export const SessionHistoryPage = lazy(() => import('src/pages/session-history'));
export const SessionDetailPage = lazy(() => import('src/pages/session-detail'));
export const SessionActivePage = lazy(() => import('src/pages/session-active'));
export const CartManagementPage = lazy(() => import('src/pages/cart-management'));
// export const CartFuelLogsPage = lazy(() => import('src/pages/cart-fuel-logs'));
export const CartFuelLogsPage = lazy(() => import('src/pages/fuel-logs'));
export const TimeSlots = lazy(() => import('src/pages/timeslots'));
export const TimeManagementPage = lazy(() => import('src/pages/time-management'));
export const LiveLeaderboard = lazy(() => import('src/pages/live-leaderboard'));
// export const CartMaintenanceLogsPage = lazy(() => import('src/pages/cart-maintenance-logs'));
export const CartMaintenanceLogsPage = lazy(() => import('src/pages/maintenance-logs'));
export const BillingsPage = lazy(() => import('src/pages/billings'));
export const BookingsPage = lazy(() => import('src/pages/bookings'));
export const Leaderboard = lazy(() => import('src/pages/leaderboard'));
export const BannerManagementPage = lazy(() => import('src/pages/banner-management'));
export const ReportsPage = lazy(() => import('src/pages/reports'));
// ----------------------------------------------------------------------

const renderFallback = (
  <Box display="flex" alignItems="center" justifyContent="center" flex="1 1 auto">
    <LinearProgress
      sx={{
        width: 1,
        maxWidth: 320,
        bgcolor: (theme) => varAlpha(theme.vars.palette.text.primaryChannel, 0.16),
        [`& .${linearProgressClasses.bar}`]: { bgcolor: 'text.primary' },
      }}
    />
  </Box>
);

function LogoutRoute() {
  const { logout } = useAuth();
  useEffect(() => { logout(); }, [logout]);
  return <Navigate to="/auth" replace />;
}

function StaffOutlet() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user) return null;
  return canAccessPath(user, pathname) ? <Outlet /> : <Navigate to={staffHome(user)} replace />;
}

export function Router() {
  return useRoutes([
    {
      path: 'auth',
      element: (
        <GuestGuard>
          <AuthLayout>
            <AuthPage />
          </AuthLayout>
        </GuestGuard>
      ),
    },

    // Dashboard Routes
    {
      element: (
        <AuthGuard>
          <DashboardLayout>
            <Suspense fallback={renderFallback}>
              <StaffOutlet />
            </Suspense>
          </DashboardLayout>
        </AuthGuard>
      ),
      children: [
        { element: <HomePage />, index: true },
        { path: 'user', element: <UserPage /> },
        { path: 'products', element: <ProductsPage /> },
        { path: 'blog', element: <BlogPage /> },

        { path: 'staff', element: <StaffManagementPage /> },
        { path: 'users', element: <UserManagement /> },
        { path: 'users/create', element: <UserCreate /> },
        { path: 'users/:userId/stats', element: <UserStatsPage /> },
        { path: 'users/:userId/history', element: <UserHistoryPage /> },

        { path: 'active-session', element: <SessionActivePage /> },
        // { path: 'sessions', element: <SessionManagementPage /> },
        { path: 'sessions/:id/:user/:groupId', element: <SessionUserLaps /> },
        { path: 'sessions/:id/lap-data', element: <SessionLaps /> },
        { path: 'sessions/history', element: <SessionHistoryPage /> },
        { path: 'sessions/:id', element: <SessionDetailPage /> },
        { path: 'carts', element: <CartManagementPage /> },
        { path: 'carts/fuel-logs', element: <CartFuelLogsPage /> },
        { path: 'timeslots', element: <TimeSlots /> },
        { path: 'bookings', element: <BookingsPage /> },
        { path: 'leaderboard', element: <Leaderboard /> },
        { path: 'live-leaderboard', element: <LiveLeaderboard /> },
        { path: 'carts/lap-logs', element: <CartLapLogsPage /> },
        { path: 'carts/maintenance-logs', element: <CartMaintenanceLogsPage /> },
        { path: 'password-hash', element: <PasswordHashPage /> },
        { path: 'plans', element: <TimeManagementPage /> },
        { path: 'discounts', element: <DiscountManagementPage /> },
        { path: 'reports', element: <ReportsPage /> },
        { path: 'billings', element: <BillingsPage /> },
        { path: 'inventory/items', element: <InventoryItemsPage /> },
        { path: 'inventory/logs', element: <InventoryLogsPage /> },
        { path: 'banners', element: <BannerManagementPage /> },
        { path: '/logout', element: <LogoutRoute /> },
      ],
    },

    // public routes
    { path: 'register-user', element: <RegisterUserPage /> },

    // Error Routes
    {
      path: '404',
      element: <Page404 />,
    },
    {
      path: '*',
      element: <Navigate to="/404" replace />,
    },
  ]);
}
