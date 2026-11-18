import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../features/auth/auth-context'
import { Alert, Button, Navigation } from '../components/ui'
import { appNavLinks } from '../routes/nav-links'
import { ProfileAvatar } from '../components/profile-avatar'
import { BrandWordmark } from '../components/brand-wordmark'

const roleLabel = (role?: string) =>
  ({
    super_admin: 'Super administrator',
    finance_admin: 'Finance administrator',
    branch_manager: 'Branch manager',
    trainer: 'Trainer',
    member: 'Member',
  })[role ?? ''] ?? 'Workspace user'

export function AuthenticatedLayout() {
  const { user, logout } = useAuth()
  const [error, setError] = useState('')
  const [navigationOpen, setNavigationOpen] = useState(false)
  const { pathname } = useLocation()
  const profileDestination = user?.role === 'member' ? '/profile' : '/dashboard'
  const title =
    pathname === '/profile'
      ? 'Profile settings'
      : (appNavLinks.find((link) => link.to === pathname)?.label ?? 'Workspace')
  const links = appNavLinks.filter(
    (link) =>
      link.to === '/dashboard' ||
      (link.to === '/membership' && user?.role === 'member') ||
      (link.to === '/class-schedule' && user?.role === 'member') ||
      (link.to === '/attendance' && user?.role === 'member') ||
      (link.to === '/personal-training/book' && user?.role === 'member') ||
      (link.to === '/guest-passes' && user?.role === 'member') ||
      (link.to === '/trainer' && user?.role === 'trainer') ||
      (user?.role === 'super_admin' &&
        ![
          '/membership',
          '/class-schedule',
          '/attendance',
          '/personal-training/book',
          '/guest-passes',
          '/trainer',
        ].includes(link.to)) ||
      (link.to === '/admin/branches' && user?.role === 'branch_manager') ||
      (link.to === '/members' && user?.role === 'branch_manager') ||
      (link.to === '/admin/classes' && user?.role === 'branch_manager') ||
      (link.to === '/admin/attendance' && user?.role === 'branch_manager') ||
      (link.to === '/admin/guest-passes' && user?.role === 'branch_manager') ||
      (link.to === '/admin/freeze-requests' &&
        user?.role === 'branch_manager') ||
      (link.to === '/billing' && user?.role === 'finance_admin') ||
      (link.to === '/reports' &&
        ['finance_admin', 'branch_manager'].includes(user?.role ?? '')),
  )

  return (
    <div className="dashboard-shell">
      <a className="ds-skip" href="#main-content">
        Skip to content
      </a>
      <aside
        className={`dashboard-sidebar ${navigationOpen ? 'is-open' : ''}`}
        id="workspace-navigation"
      >
        <div className="dashboard-brand-row">
          <Link className="dashboard-brand" to="/dashboard">
            <img src="/brand/sl-gym-mark.png" alt="" />
            <span>
              <BrandWordmark />
              <small>Fitness workspace</small>
            </span>
          </Link>
          <button
            aria-label="Close navigation"
            className="dashboard-nav-close"
            type="button"
            onClick={() => setNavigationOpen(false)}
          >
            Close
          </button>
        </div>
        <Link
          aria-label={`Open ${user?.full_name ?? 'my'} profile`}
          className="dashboard-user-card"
          to={profileDestination}
          onClick={() => setNavigationOpen(false)}
        >
          <ProfileAvatar
            fullName={user?.full_name}
            photoUrl={user?.photo_url}
          />
          <span className="min-w-0">
            <strong>{user?.full_name}</strong>
            <small>{roleLabel(user?.role)}</small>
          </span>
        </Link>
        <p className="dashboard-nav-label">Main menu</p>
        <Navigation
          label="Workspace navigation"
          compact
          onNavigate={() => setNavigationOpen(false)}
          links={links}
        />
        <div className="dashboard-sidebar-footer">
          <Link to="/">View public website</Link>
          <button
            type="button"
            onClick={async () => {
              try {
                await logout()
              } catch {
                setError('Logout failed. Please retry.')
              }
            }}
          >
            Log out
          </button>
        </div>
      </aside>
      {navigationOpen && (
        <button
          aria-label="Close navigation overlay"
          className="dashboard-overlay"
          type="button"
          onClick={() => setNavigationOpen(false)}
        />
      )}
      <div className="dashboard-stage">
        <header className="dashboard-topbar">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              aria-controls="workspace-navigation"
              aria-expanded={navigationOpen}
              className="lg:hidden"
              size="sm"
              variant="secondary"
              onClick={() => setNavigationOpen((current) => !current)}
            >
              {navigationOpen ? 'Close menu' : 'Open menu'}
            </Button>
            <div className="min-w-0">
              <p>Workspace</p>
              <strong className="dashboard-topbar-title">{title}</strong>
            </div>
          </div>
          <div className="dashboard-topbar-actions">
            <span className="dashboard-live">
              <i /> Live data
            </span>
            <Link to={profileDestination} aria-label="Open my profile">
              <ProfileAvatar
                fullName={user?.full_name}
                photoUrl={user?.photo_url}
              />
            </Link>
          </div>
        </header>
        {error && (
          <div className="px-4 pt-4 sm:px-6 lg:px-8">
            <Alert title="Session error" variant="error">
              {error}
            </Alert>
          </div>
        )}
        <main className="dashboard-content" id="main-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
