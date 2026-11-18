import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../src/routes/app-routes'

const user = {
  id: 1,
  full_name: 'Ada Member',
  email: 'ada@example.com',
  role: 'member',
  managed_branch_id: null,
}
const response = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
})
function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
}
afterEach(() => vi.unstubAllGlobals())

describe('Account access', () => {
  it('redirects a visitor away from protected pages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(response({ error: 'Missing session' }, 401)),
    )
    open('/dashboard')
    expect(
      await screen.findByRole('heading', { name: 'Log in' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Workspace navigation' }),
    ).not.toBeInTheDocument()
  })
  it('blocks a member from the admin screen even via a direct URL', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          response({ user, expires_at: Date.now() / 1000 + 1800 }),
        ),
    )
    open('/members')
    expect(await screen.findByText('Access denied')).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Billing' }),
    ).not.toBeInTheDocument()
  })
  it('logs in using the API and logs out through the server', async () => {
    let signedIn = false
    const fetch = vi.fn(async (url: string) => {
      if (url.endsWith('/auth/login')) {
        signedIn = true
        return response({ user })
      }
      if (url.endsWith('/auth/logout')) {
        signedIn = false
        return response({ message: 'Logged out' })
      }
      return signedIn
        ? response({ user, expires_at: Date.now() / 1000 + 1800 })
        : response({}, 401)
    })
    vi.stubGlobal('fetch', fetch)
    open('/login')
    await userEvent.type(screen.getByLabelText(/^Email/), 'ada@example.com')
    await userEvent.type(screen.getByLabelText(/^Password/), 'securepass123')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByText('Welcome, Ada Member')).toBeInTheDocument()
    const menuButton = screen.getByRole('button', { name: 'Open menu' })
    expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(menuButton)
    expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    await userEvent.click(screen.getByRole('link', { name: 'My account' }))
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(
      await screen.findByRole('heading', { name: 'Log in' }),
    ).toBeInTheDocument()
    expect(signedIn).toBe(false)
  })
  it('sends an administrator to their workspace instead of a stale member page', async () => {
    const administrator = {
      ...user,
      full_name: 'SL Gym/FIT Administrator',
      email: 'admin@example.com',
      role: 'super_admin',
    }
    let signedIn = false
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/auth/login')) {
          signedIn = true
          return response({ user: administrator })
        }
        if (url.endsWith('/auth/me')) {
          return signedIn
            ? response({
                user: administrator,
                expires_at: Date.now() / 1000 + 1800,
              })
            : response({}, 401)
        }
        return response({ error: 'Not available in this test' }, 503)
      }),
    )

    open('/guest-passes')
    expect(
      await screen.findByRole('heading', { name: 'Log in' }),
    ).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText(/^Email/), administrator.email)
    await userEvent.type(screen.getByLabelText(/^Password/), 'securepass123')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(
      await screen.findByRole('link', { name: 'Operations overview' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByText('Access denied')).not.toBeInTheDocument()
  })
  it('submits member registration without a client-selected role', async () => {
    const fetch = vi.fn(async (url: string) =>
      url.endsWith('/auth/register')
        ? response({ id: 1 }, 201)
        : response({}, 401),
    )
    vi.stubGlobal('fetch', fetch)
    open('/register')
    await userEvent.type(screen.getByLabelText(/^Full name/), 'Ada Member')
    await userEvent.type(screen.getByLabelText(/^Email/), 'ada@example.com')
    await userEvent.type(screen.getByLabelText(/^Password/), 'securepass123')
    await userEvent.click(screen.getByLabelText(/I agree to the Terms/i))
    await userEvent.click(
      screen.getByRole('button', { name: 'Create your account' }),
    )
    expect(
      await screen.findByText('Account created. You can now log in.'),
    ).toBeInTheDocument()
    const call = fetch.mock.calls.find(([url]) =>
      url.endsWith('/auth/register'),
    )
    expect(call).toBeDefined()
    expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({
      terms_accepted: true,
    })
  })
  it('blocks an invalid registration before sending it to the API', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    open('/register')
    await userEvent.type(screen.getByLabelText(/^Full name/), 'A')
    await userEvent.type(screen.getByLabelText(/^Email/), 'not-an-email')
    await userEvent.type(screen.getByLabelText(/^Password/), 'short')
    await userEvent.click(
      screen.getByRole('button', { name: 'Create your account' }),
    )
    expect(screen.getByLabelText(/^Full name/)).toHaveAttribute(
      'minlength',
      '2',
    )
    expect(screen.getByLabelText(/^Email/)).toBeInvalid()
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute('minlength', '8')
    expect(
      fetch.mock.calls.some(([url]) => String(url).endsWith('/auth/register')),
    ).toBe(false)
  })
  it('shows only relevant button-style account actions on login', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({}, 401)))
    open('/login')

    expect(
      await screen.findByRole('heading', { name: 'Log in' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveClass(
      'auth-action-button',
    )
    expect(screen.getByRole('link', { name: 'Forgot password' })).toHaveClass(
      'auth-action-button',
    )
    const accountHelp = screen.getByRole('navigation', {
      name: 'Account help',
    })
    expect(
      within(accountHelp).queryByRole('link', { name: 'Log in' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('Use reset token')).not.toBeInTheDocument()
  })
  it('uses the emailed reset token without exposing a manual token field', async () => {
    const fetch = vi.fn(async (url: string) =>
      url.endsWith('/auth/reset-password')
        ? response({ message: 'Password updated. Please log in.' })
        : response({}, 401),
    )
    vi.stubGlobal('fetch', fetch)
    open('/reset-password?token=secure-email-token')

    await userEvent.type(screen.getByLabelText(/^Password/), 'replacement123')
    await userEvent.click(
      screen.getByRole('button', { name: 'Reset password' }),
    )

    expect(
      await screen.findByText('Password updated. Please log in.'),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText(/Reset token/i)).not.toBeInTheDocument()
    const call = fetch.mock.calls.find(([url]) =>
      String(url).endsWith('/auth/reset-password'),
    )
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({
      password: 'replacement123',
      token: 'secure-email-token',
    })
  })
  it('shows a retry state if the session server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Offline')))
    open('/dashboard')
    expect(await screen.findByText('Session unavailable')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })
  it('removes protected content when the session expires', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          response({ user, expires_at: Date.now() / 1000 + 1800 }),
        ),
    )
    open('/dashboard')
    await screen.findByText('Welcome, Ada Member')
    window.dispatchEvent(new Event('session-expired'))
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Log in' }),
      ).toBeInTheDocument(),
    )
  })
})
