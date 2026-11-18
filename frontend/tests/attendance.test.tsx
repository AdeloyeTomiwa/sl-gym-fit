import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../src/routes/app-routes'

const response = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
})

afterEach(() => vi.unstubAllGlobals())

describe('Attendance', () => {
  it('allows a member to check in to an eligible branch', async () => {
    const fetch = vi.fn(async (url: string, options?: RequestInit) => {
      if (url.endsWith('/auth/me'))
        return response({
          user: {
            id: 7,
            full_name: 'Ada Member',
            email: 'ada@example.com',
            role: 'member',
          },
          expires_at: Date.now() / 1000 + 1800,
        })
      if (url.endsWith('/public/catalog'))
        return response({
          branches: [{ id: 2, name: 'Enugu Central', city: 'Enugu' }],
        })
      if (url.endsWith('/attendance/check-in') && options?.method === 'POST')
        return response({ id: 15, status: 'checked_in' }, 201)
      if (url.endsWith('/attendance/me')) return response({ items: [] })
      return response({}, 404)
    })
    vi.stubGlobal('fetch', fetch)

    render(
      <MemoryRouter initialEntries={['/attendance']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    await userEvent.click(
      await screen.findByRole('button', { name: 'Check in' }),
    )
    await waitFor(() =>
      expect(
        screen.getByText('You are checked in. Have a great workout!'),
      ).toBeInTheDocument(),
    )
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/attendance\/check-in$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ branch_id: 2 }),
      }),
    )
  })

  it('shows branch attendance controls to administrators', async () => {
    const fetch = vi.fn(async (url: string) => {
      if (url.endsWith('/auth/me'))
        return response({
          user: {
            id: 1,
            full_name: 'Admin User',
            email: 'admin@example.com',
            role: 'super_admin',
          },
          expires_at: Date.now() / 1000 + 1800,
        })
      if (url.endsWith('/public/catalog'))
        return response({ branches: [{ id: 2, name: 'Enugu Central' }] })
      if (url.includes('/attendance/report'))
        return response({ total_visits: 1, daily: [] })
      if (url.includes('/attendance')) return response({ items: [] })
      return response({}, 404)
    })
    vi.stubGlobal('fetch', fetch)

    render(
      <MemoryRouter initialEntries={['/admin/attendance']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', { name: 'Daily branch attendance' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Member user ID')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Check in member' }),
    ).toBeDisabled()
    expect(
      fetch.mock.calls.filter(([url]) => String(url).includes('/attendance?')),
    ).toHaveLength(1)
  })

  it('shows a retryable error when attendance cannot be loaded', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/auth/me'))
          return response({
            user: {
              id: 1,
              full_name: 'Admin User',
              email: 'admin@example.com',
              role: 'super_admin',
            },
            expires_at: Date.now() / 1000 + 1800,
          })
        if (url.endsWith('/public/catalog'))
          return response({ branches: [{ id: 2, name: 'Enugu Central' }] })
        if (url.includes('/attendance'))
          return response({ error: 'Attendance query failed' }, 400)
        return response({}, 404)
      }),
    )

    render(
      <MemoryRouter initialEntries={['/admin/attendance']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', { name: 'Attendance unavailable' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Attendance query failed')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Loading attendance operations'),
    ).not.toBeInTheDocument()
  })
})
