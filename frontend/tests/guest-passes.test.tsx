import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../src/routes/app-routes'

const response = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
})
const auth = (role: string) => ({
  user: { id: 1, full_name: 'Test User', email: 'test@example.com', role },
  expires_at: Date.now() / 1000 + 1800,
})

afterEach(() => vi.unstubAllGlobals())

describe('Guest passes', () => {
  it('creates a guest pass from the member entitlement', async () => {
    const fetch = vi.fn(async (url: string, options?: RequestInit) => {
      if (url.endsWith('/auth/me')) return response(auth('member'))
      if (url.endsWith('/public/catalog'))
        return response({ branches: [{ id: 2, name: 'Abuja Central' }] })
      if (url.endsWith('/guest-passes') && options?.method === 'POST')
        return response({ token: 'shareable-guest-token-123456789' }, 201)
      if (url.endsWith('/guest-passes/me'))
        return response({
          entitlement: { allowed: 2, used: 0, remaining: 2 },
          items: [],
        })
      return response({}, 404)
    })
    vi.stubGlobal('fetch', fetch)
    render(
      <MemoryRouter initialEntries={['/guest-passes']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    await screen.findByRole('heading', { name: 'Guest passes' })
    await userEvent.type(screen.getByLabelText(/^Guest name/), 'Ada Guest')
    await userEvent.selectOptions(screen.getByLabelText(/^Branch/), '2')
    fireEvent.change(screen.getByLabelText(/^Visit date/), {
      target: { value: '2030-10-02' },
    })
    await userEvent.click(
      screen.getByRole('button', { name: 'Create guest pass' }),
    )
    await waitFor(() =>
      expect(
        screen.getByText(
          'The pass is ready and remains available in your pass history.',
        ),
      ).toBeInTheDocument(),
    )
    expect(
      screen.queryByText(/Cannot read properties of null/),
    ).not.toBeInTheDocument()
  })

  it('reopens a created pass with its dates, phone and entry code', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/auth/me')) return response(auth('member'))
        if (url.endsWith('/public/catalog'))
          return response({ branches: [{ id: 2, name: 'Abuja Central' }] })
        if (url.endsWith('/guest-passes/me'))
          return response({
            entitlement: { allowed: 2, used: 1, remaining: 1 },
            items: [
              {
                id: 8,
                guest_name: 'Ada Guest',
                guest_phone: '+2348012345678',
                branch_name: 'Abuja Central',
                valid_from: '2030-10-01T23:00:00',
                expires_at: '2030-10-02T23:00:00',
                status: 'issued',
                token: 'saved-entry-code-123456789',
              },
            ],
          })
        return response({}, 404)
      }),
    )
    render(
      <MemoryRouter initialEntries={['/guest-passes']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    await userEvent.click(await screen.findByText('Review'))
    expect(screen.getByText('saved-entry-code-123456789')).toBeInTheDocument()
    expect(screen.getByText('+2348012345678')).toBeInTheDocument()
    expect(screen.getByText('Expires')).toBeInTheDocument()
  })

  it('shows guest pass redemption and branch visibility to administrators', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/auth/me')) return response(auth('super_admin'))
        if (url.endsWith('/public/catalog'))
          return response({ branches: [{ id: 2, name: 'Abuja Central' }] })
        if (url.includes('/guest-passes')) return response({ items: [] })
        return response({}, 404)
      }),
    )
    render(
      <MemoryRouter initialEntries={['/admin/guest-passes']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    expect(
      await screen.findByRole('heading', { name: 'Guest pass visibility' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^Guest entry code/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Use pass' })).toBeInTheDocument()
  })
})
