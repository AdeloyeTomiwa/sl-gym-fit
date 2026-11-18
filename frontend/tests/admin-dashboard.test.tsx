import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../src/routes/app-routes'

const response = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
})
afterEach(() => vi.unstubAllGlobals())

describe('Admin dashboard', () => {
  it('renders real API metrics and branch performance', async () => {
    const fetch = vi.fn(async (url: string) => {
      if (url.endsWith('/auth/me'))
        return response({
          user: {
            id: 1,
            full_name: 'Admin',
            email: 'admin@example.com',
            role: 'super_admin',
          },
          expires_at: Date.now() / 1000 + 1800,
        })
      if (url.endsWith('/reports/overview'))
        return response({
          generated_at: '2030-10-01T10:00:00',
          period: { month_start: '2030-10-01', currency: 'NGN' },
          metrics: {
            total_members: 42,
            active_memberships: 30,
            expired_memberships: 8,
            new_members: 4,
            revenue_kobo: 9000000,
            monthly_revenue_kobo: 2500000,
            attendance_today: 12,
            attendance_this_month: 100,
            upcoming_classes: 3,
            pending_freeze_requests: 2,
            payment_failures: 1,
          },
          branches: [
            {
              id: 2,
              name: 'Abuja Central',
              city: 'Abuja',
              status: 'active',
              active_members: 10,
              attendance_this_month: 35,
              monthly_revenue_kobo: 1000000,
              upcoming_classes: 2,
            },
          ],
          upcoming_classes: [
            {
              id: 5,
              title: 'Strength Lab',
              branch_name: 'Abuja Central',
              start_time: '2030-10-02T10:00:00',
              capacity: 15,
              confirmed: 9,
              waitlisted: 1,
            },
          ],
          recent_members: [],
          revenue_trend: [
            { month: 'May 2030', amount_kobo: 1000000 },
            { month: 'Jun 2030', amount_kobo: 1500000 },
            { month: 'Jul 2030', amount_kobo: 1800000 },
            { month: 'Aug 2030', amount_kobo: 2200000 },
            { month: 'Sep 2030', amount_kobo: 2000000 },
            { month: 'Oct 2030', amount_kobo: 2500000 },
          ],
        })
      return response({}, 404)
    })
    vi.stubGlobal('fetch', fetch)
    render(
      <MemoryRouter initialEntries={['/operations']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    expect(
      await screen.findByRole(
        'heading',
        { name: 'Administration dashboard' },
        { timeout: 3000 },
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('42')).toBeInTheDocument()
    expect(screen.getAllByText('Abuja Central').length).toBeGreaterThan(0)
    expect(screen.getByText('Strength Lab')).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Six month revenue chart' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Branch attendance chart' }),
    ).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/reports\/overview$/),
      expect.anything(),
    )
  })

  it('keeps My account separate from the real-time operations charts', async () => {
    const fetch = vi.fn(async (url: string) =>
      url.endsWith('/auth/me')
        ? response({
            user: {
              id: 1,
              full_name: 'Admin',
              email: 'admin@example.com',
              role: 'super_admin',
              managed_branch_id: null,
            },
            expires_at: Date.now() / 1000 + 1800,
          })
        : response({}, 404),
    )
    vi.stubGlobal('fetch', fetch)
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    expect(await screen.findByText('Account & security')).toBeInTheDocument()
    expect(
      screen.getAllByText('Super administrator').length,
    ).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Your administrative tools')).toBeInTheDocument()
    expect(
      screen.queryByRole('img', { name: 'Six month revenue chart' }),
    ).not.toBeInTheDocument()
    expect(
      fetch.mock.calls.some(([url]) =>
        String(url).endsWith('/reports/overview'),
      ),
    ).toBe(false)
    expect(
      fetch.mock.calls.some(([url]) =>
        String(url).endsWith('/members/me/dashboard'),
      ),
    ).toBe(false)
  })

  it('loads, filters and opens database-backed member details', async () => {
    const fetch = vi.fn(async (url: string) => {
      if (url.endsWith('/auth/me'))
        return response({
          user: {
            id: 1,
            full_name: 'Admin',
            email: 'admin@example.com',
            role: 'super_admin',
          },
          expires_at: Date.now() / 1000 + 1800,
        })
      if (url.includes('/members?'))
        return response({
          items: [
            {
              id: 7,
              full_name: 'Ada Member',
              email: 'ada@example.com',
              is_active: true,
              joined_at: '2030-01-01T10:00:00',
              profile: {
                membership_number: 'SLG-ADA',
                phone: '+2348011111111',
                preferred_branch: 'Lagos Central',
              },
              membership: {
                status: 'active',
                plan_name: 'Annual',
                home_branch: 'Lagos Central',
                start_date: '2030-01-01T00:00:00',
                end_date: '2030-12-31T00:00:00',
              },
            },
          ],
          page: 1,
          per_page: 20,
          total: 1,
          pages: 1,
        })
      return response({}, 404)
    })
    vi.stubGlobal('fetch', fetch)
    render(
      <MemoryRouter initialEntries={['/members']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Ada Member')).toBeInTheDocument()
    expect(screen.getByText('Annual')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Search members'), {
      target: { value: 'SLG-ADA' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() =>
      expect(
        fetch.mock.calls.some(([url]) =>
          String(url).includes('search=SLG-ADA'),
        ),
      ).toBe(true),
    )
    fireEvent.click(screen.getByRole('button', { name: 'View details' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('+2348011111111')
    expect(screen.getByRole('dialog')).toHaveTextContent('SLG-ADA')
  })
})
