import type { StaffAccount } from 'src/services/api/staff.api';

const routePermissions: Record<string, string> = {
  'staff': 'staff',
  'bookings': 'bookings',
  'users': 'customers',
  'active-session': 'race',
  'sessions': 'race',
  'leaderboard': 'race',
  'live-leaderboard': 'race',
  'carts': 'maintenance',
  'inventory': 'inventory',
};

export function canAccessPath(user: StaffAccount, path: string) {
  const section = path.split('/').filter(Boolean)[0];
  if (section === 'logout') return true;
  if (section === 'staff') return user.permissions.includes('staff');
  const permission = routePermissions[section];
  return user.permissions.includes('all') || user.permissions.includes(permission);
}

export function staffHome(user: StaffAccount) {
  return ['/', '/bookings', '/active-session', '/carts'].find((path) => canAccessPath(user, path)) || '/404';
}
