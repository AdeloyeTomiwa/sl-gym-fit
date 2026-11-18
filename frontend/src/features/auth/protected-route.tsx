import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Button, ErrorState, LoadingState } from '../../components/ui'
import { useAuth, type Role } from './auth-context'

export function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { user, loading, error, reload } = useAuth()
  const location = useLocation()
  if (loading)
    return <LoadingState title="Checking session" message="Please wait" />
  if (error)
    return (
      <ErrorState
        title="Session unavailable"
        message={error}
        action={<Button onClick={() => void reload()}>Retry</Button>}
      />
    )
  if (!user)
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    )
  if (roles && !roles.includes(user.role))
    return (
      <ErrorState
        title="Access denied"
        message="Your account cannot access this page."
      />
    )
  return <Outlet />
}
