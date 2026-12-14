import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button, Input } from '../../components/ui'
import { BrandWordmark } from '../../components/brand-wordmark'
import { CheckIcon, SparkleIcon } from '../../components/public/site-icons'
import { useAuth, type Role } from '../../features/auth/auth-context'
import {
  defaultRouteForRole,
  postLoginRoute,
} from '../../features/auth/post-login-route'

const staffRoles: Role[] = [
  'super_admin',
  'branch_manager',
  'finance_admin',
  'trainer',
]

const highlights = [
  'Members, memberships and freeze requests',
  'Branches, plans and class schedules',
  'Billing, reports and audit logs',
]

/** Separate sign-in for administrators; members use /login. */
export function AdminLoginPage() {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loading && user && staffRoles.includes(user.role))
    return <Navigate to={defaultRouteForRole(user.role)} replace />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const data = new FormData(event.currentTarget)
    try {
      const account = await login(
        String(data.get('email') ?? ''),
        String(data.get('password') ?? ''),
        'admin',
      )
      const from = (location.state as { from?: string } | null)?.from
      navigate(postLoginRoute(account.role, from), { replace: true })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="site adm-login">
      <aside className="adm-login-brand">
        <Link className="adm-login-logo" to="/">
          <img src="/brand/sl-gym-mark.png" alt="" width="52" height="52" />
          <BrandWordmark />
        </Link>
        <div>
          <p className="site-kicker site-kicker-dark">
            <SparkleIcon />
            Admin console
          </p>
          <h2>Run every branch from one place.</h2>
          <ul>
            {highlights.map((item) => (
              <li key={item}>
                <CheckIcon />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="adm-login-note">
          Staff access only. Every administrator sign-in is recorded.
        </p>
        <SparkleIcon className="adm-login-spark" />
      </aside>

      <main className="adm-login-main" id="main-content">
        <div className="adm-login-card">
          <p className="site-kicker">Administrator</p>
          <h1>Admin sign in</h1>
          <p className="adm-login-lede">
            Use your staff account to open the SL Gym/FIT dashboard.
          </p>
          <form className="adm-login-form" onSubmit={submit}>
            <Input
              label="Staff email"
              name="email"
              type="email"
              required
              autoComplete="username"
            />
            <Input
              label="Password"
              name="password"
              type="password"
              required
              maxLength={128}
              autoComplete="current-password"
            />
            {error && (
              <p className="adm-login-error" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" loading={busy} fullWidth>
              Sign in to dashboard
            </Button>
          </form>
          <nav className="adm-login-links" aria-label="Other sign-in options">
            <Link to="/forgot-password">Forgot password?</Link>
            <Link to="/login">Member login</Link>
            <Link to="/">Back to website</Link>
          </nav>
        </div>
      </main>
    </div>
  )
}
