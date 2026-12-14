import type { Role } from './auth-context'

const routeRoles: Array<{ prefix: string; roles: Role[] }> = [
  {
    prefix: '/personal-training/book',
    roles: ['member'],
  },
  {
    prefix: '/admin/freeze-requests',
    roles: ['super_admin', 'branch_manager'],
  },
  {
    prefix: '/admin/guest-passes',
    roles: ['super_admin', 'branch_manager'],
  },
  {
    prefix: '/admin/announcements',
    roles: ['super_admin'],
  },
  { prefix: '/admin/staff', roles: ['super_admin'] },
  {
    prefix: '/admin/audit-logs',
    roles: ['super_admin'],
  },
  {
    prefix: '/admin/attendance',
    roles: ['super_admin', 'branch_manager'],
  },
  {
    prefix: '/admin/branches',
    roles: ['super_admin', 'branch_manager'],
  },
  {
    prefix: '/admin/classes',
    roles: ['super_admin', 'branch_manager'],
  },
  { prefix: '/admin/plans', roles: ['super_admin'] },
  { prefix: '/class-schedule', roles: ['member'] },
  { prefix: '/guest-passes', roles: ['member'] },
  { prefix: '/membership', roles: ['member'] },
  { prefix: '/attendance', roles: ['member'] },
  { prefix: '/profile', roles: ['member'] },
  { prefix: '/operations', roles: ['super_admin'] },
  { prefix: '/members', roles: ['super_admin', 'branch_manager'] },
  { prefix: '/billing', roles: ['super_admin', 'finance_admin'] },
  {
    prefix: '/reports',
    roles: ['super_admin', 'finance_admin', 'branch_manager'],
  },
  { prefix: '/trainer', roles: ['trainer'] },
]

export function defaultRouteForRole(role: Role) {
  return (
    {
      member: '/dashboard',
      trainer: '/trainer',
      branch_manager: '/members',
      finance_admin: '/billing',
      super_admin: '/operations',
    } satisfies Record<Role, string>
  )[role]
}

function isRoute(path: string, prefix: string) {
  return path === prefix || path.startsWith(`${prefix}?`)
}

export function postLoginRoute(role: Role, requested?: string) {
  if (!requested?.startsWith('/') || requested.startsWith('//')) {
    return defaultRouteForRole(role)
  }
  if (isRoute(requested, '/dashboard')) return requested
  if (isRoute(requested, '/payment/verify')) return requested
  const rule = routeRoles.find(({ prefix }) => isRoute(requested, prefix))
  return rule?.roles.includes(role) ? requested : defaultRouteForRole(role)
}

const adminAreas = [
  '/operations',
  '/admin',
  '/members',
  '/billing',
  '/reports',
  '/trainer',
]

/** Staff-only areas send signed-out visitors to the separate admin sign-in. */
export function isAdminArea(pathname: string) {
  return adminAreas.some(
    (area) => pathname === area || pathname.startsWith(`${area}/`),
  )
}
