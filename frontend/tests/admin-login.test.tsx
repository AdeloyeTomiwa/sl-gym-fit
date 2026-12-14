import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../src/routes/app-routes'
import { isAdminArea } from '../src/features/auth/post-login-route'

const admin = {
  id: 7,
  full_name: 'Ada Admin',
  email: 'admin@example.com',
  role: 'super_admin',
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

describe('Separate admin sign-in', () => {
  it('sends signed-out visitors from admin pages to the admin login', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({}, 401)))
    open('/operations')
    expect(
      await screen.findByRole('heading', { name: 'Admin sign in' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Main navigation' }),
    ).not.toBeInTheDocument()
  })

  it('signs administrators in through the admin endpoint', async () => {
    let signedIn = false
    const fetch = vi.fn(async (url: string) => {
      if (url.endsWith('/auth/admin/login')) {
        signedIn = true
        return response({ user: admin })
      }
      return signedIn
        ? response({ user: admin, expires_at: Date.now() / 1000 + 1800 })
        : response({}, 401)
    })
    vi.stubGlobal('fetch', fetch)
    open('/admin/login')
    await userEvent.type(
      await screen.findByLabelText(/Staff email/),
      'admin@example.com',
    )
    await userEvent.type(screen.getByLabelText(/Password/), 'securepass123')
    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in to dashboard' }),
    )
    expect(
      fetch.mock.calls.some(([url]) =>
        String(url).endsWith('/auth/admin/login'),
      ),
    ).toBe(true)
    expect(
      fetch.mock.calls.some(([url]) => String(url).endsWith('/auth/login')),
    ).toBe(false)
    expect(
      await screen.findByRole('navigation', { name: 'Workspace navigation' }),
    ).toBeInTheDocument()
  })

  it('shows the server refusal for non-admin accounts', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('/auth/admin/login')
          ? response(
              { error: 'This account does not have administrator access.' },
              403,
            )
          : response({}, 401),
      ),
    )
    open('/admin/login')
    await userEvent.type(
      await screen.findByLabelText(/Staff email/),
      'member@example.com',
    )
    await userEvent.type(screen.getByLabelText(/Password/), 'securepass123')
    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in to dashboard' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This account does not have administrator access.',
    )
  })

  it('treats only staff sections as admin areas', () => {
    expect(isAdminArea('/operations')).toBe(true)
    expect(isAdminArea('/admin/plans')).toBe(true)
    expect(isAdminArea('/members')).toBe(true)
    expect(isAdminArea('/membership')).toBe(false)
    expect(isAdminArea('/dashboard')).toBe(false)
  })
})
