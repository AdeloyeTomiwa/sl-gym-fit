import { useState, type FormEvent } from 'react'
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { Alert, Button, Card, Checkbox, Input } from '../../components/ui'
import { useAuth } from '../../features/auth/auth-context'
import { postLoginRoute } from '../../features/auth/post-login-route'
import { fetchJson } from '../../lib/http-client'

type Mode = 'login' | 'register' | 'forgot-password' | 'reset-password'
const titles = {
  login: 'Log in',
  register: 'Create your account',
  'forgot-password': 'Forgot password',
  'reset-password': 'Reset password',
}
const accountActions: Record<Mode, { to: string; label: string }[]> = {
  login: [
    { to: '/register', label: 'Create account' },
    { to: '/forgot-password', label: 'Forgot password' },
  ],
  register: [{ to: '/login', label: 'Return to login' }],
  'forgot-password': [
    { to: '/login', label: 'Return to login' },
    { to: '/register', label: 'Create account' },
  ],
  'reset-password': [
    { to: '/login', label: 'Return to login' },
    { to: '/forgot-password', label: 'Request another reset link' },
  ],
}
export function AuthPage({ mode }: { mode: Mode }) {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const resetToken = searchParams.get('token')?.trim() ?? ''
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '')
    const password = String(data.get('password') ?? '')
    try {
      if (mode === 'login') {
        const account = await login(email, password)
        const from = (location.state as { from?: string } | null)?.from
        navigate(postLoginRoute(account.role, from), { replace: true })
      } else if (mode === 'register') {
        await fetchJson('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            email,
            password,
            full_name: data.get('full_name'),
            terms_accepted: data.get('terms_accepted') === 'on',
          }),
        })
        setMessage('Account created. You can now log in.')
      } else {
        const body =
          mode === 'forgot-password'
            ? { email }
            : { password, token: resetToken }
        const result = await fetchJson<{ message: string }>(`/auth/${mode}`, {
          method: 'POST',
          body: JSON.stringify(body),
        })
        setMessage(result.message)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="public-auth-layout">
      <figure className="public-auth-photo">
        <img
          src="/images/nigerian-strength-v2.webp"
          alt="Black Nigerian woman strength training with dumbbells in a professional gym"
        />
        <figcaption>
          <strong>Your training, always within reach.</strong>
          <span>Manage your membership, classes and progress securely.</span>
        </figcaption>
      </figure>
      <Card className="public-auth-card">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {titles[mode]}
        </h1>
        <form className="mt-6 space-y-4" onSubmit={submit}>
          {mode === 'register' && (
            <Input
              label="Full name"
              name="full_name"
              required
              minLength={2}
              maxLength={120}
              autoComplete="name"
            />
          )}
          {mode !== 'reset-password' && (
            <Input
              label="Email"
              name="email"
              type="email"
              required
              autoComplete="email"
            />
          )}
          {mode === 'reset-password' && !resetToken && (
            <Alert title="Reset link required" variant="error">
              Request a new password reset link and open it from your email.
            </Alert>
          )}
          {mode !== 'forgot-password' && (
            <Input
              label="Password"
              name="password"
              type="password"
              required
              minLength={mode === 'login' ? 1 : 8}
              maxLength={128}
              autoComplete={
                mode === 'login' ? 'current-password' : 'new-password'
              }
              hint={
                mode === 'login'
                  ? undefined
                  : 'At least 8 characters; at most 72 UTF-8 bytes.'
              }
            />
          )}
          {mode === 'register' && (
            <Checkbox
              required
              name="terms_accepted"
              label={
                <span>
                  I agree to the{' '}
                  <Link to="/terms" target="_blank" rel="noreferrer">
                    Terms and conditions
                  </Link>{' '}
                  and confirm that I have read the{' '}
                  <Link to="/privacy" target="_blank" rel="noreferrer">
                    Privacy policy
                  </Link>
                  .
                </span>
              }
            />
          )}
          <Button
            type="submit"
            loading={busy}
            fullWidth
            disabled={mode === 'reset-password' && !resetToken}
          >
            {titles[mode]}
          </Button>
          {mode === 'login' && (
            <p className="auth-cookie-notice">
              Logging in uses essential security cookies. See our{' '}
              <Link to="/cookies">Cookie policy</Link>.
            </p>
          )}
        </form>
        {error && (
          <Alert title="Unable to continue" variant="error">
            {error}
          </Alert>
        )}
        {message && (
          <Alert title="Account update" variant="success">
            {message}
          </Alert>
        )}
        <nav className="auth-account-actions" aria-label="Account help">
          {accountActions[mode].map((action) => (
            <Link className="auth-action-button" key={action.to} to={action.to}>
              {action.label}
            </Link>
          ))}
        </nav>
      </Card>
    </div>
  )
}
