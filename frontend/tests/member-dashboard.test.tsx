import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { AppRoutes } from '../src/routes/app-routes'

const response = (body: unknown) => ({
  ok: true,
  status: 200,
  json: async () => body,
})

afterEach(() => vi.unstubAllGlobals())

describe('Member dashboard', () => {
  it('uploads and deletes a profile picture while keeping an initials fallback', async () => {
    let hasPhoto = false
    const fetch = vi.fn(async (url: string, options?: RequestInit) => {
      if (url.endsWith('/auth/me'))
        return response({
          user: {
            id: 7,
            email: 'member@example.com',
            full_name: 'Ada Member',
            role: 'member',
            managed_branch_id: null,
            photo_url: hasPhoto ? '/api/v1/members/me/profile-photo' : null,
          },
          expires_at: Date.now() / 1000 + 1800,
        })
      if (url.endsWith('/members/me/dashboard'))
        return response({
          profile: {
            membership_number: 'SLG-000007',
            preferred_branch: 'Enugu Central',
            photo_url: hasPhoto ? '/api/v1/members/me/profile-photo' : null,
          },
          membership: null,
          attendance: {
            total_visits: 0,
            visits_this_month: 0,
            last_check_in: null,
          },
          upcoming_classes: [],
          payments: { total_paid_kobo: 0, recent: [] },
          notifications: { unread_count: 0, items: [] },
        })
      if (
        url.endsWith('/members/me/profile-photo') &&
        options?.method === 'POST'
      ) {
        hasPhoto = true
        expect(options.body).toBeInstanceOf(FormData)
        expect((options.headers as Headers).has('Content-Type')).toBe(false)
        return response({ photo_url: '/api/v1/members/me/profile-photo' })
      }
      if (
        url.endsWith('/members/me/profile-photo') &&
        options?.method === 'DELETE'
      ) {
        hasPhoto = false
        return response({ photo_url: null })
      }
      return { ok: false, status: 404, json: async () => ({}) }
    })
    vi.stubGlobal('fetch', fetch)
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    await screen.findByRole('heading', { name: /welcome, ada member/i })
    expect(
      screen.queryByRole('heading', { name: 'Profile settings' }),
    ).not.toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('link', { name: 'Open Ada Member profile' }),
    )
    await screen.findByRole('heading', { name: 'Profile settings' })
    expect(
      screen.getAllByLabelText('Ada Member profile picture')[0],
    ).toHaveTextContent('AM')
    const file = new File(
      [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])],
      'ada.png',
      { type: 'image/png' },
    )
    await userEvent.upload(
      screen.getByLabelText('Choose a new profile picture'),
      file,
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Upload picture' }),
    )
    expect(
      await screen.findByText('Your profile picture has been updated.'),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen
          .getAllByLabelText('Ada Member profile picture')
          .every((avatar) => avatar.querySelector('img')),
      ).toBe(true),
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Delete picture' }),
    )
    expect(
      await screen.findByText(/initials icon is now displayed/),
    ).toBeInTheDocument()
  })

  it('renders database-backed membership, activity and actions', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/auth/me'))
          return response({
            user: {
              id: 7,
              email: 'member@example.com',
              full_name: 'Ada Member',
              role: 'member',
              managed_branch_id: null,
            },
            expires_at: Date.now() / 1000 + 1800,
          })
        if (url.endsWith('/members/me/dashboard'))
          return response({
            profile: {
              membership_number: 'SLG-000007',
              preferred_branch: 'Enugu Central',
            },
            membership: {
              status: 'active',
              plan_name: 'Core Plus',
              home_branch: 'Enugu Central',
              start_date: '2026-09-01T00:00:00Z',
              end_date: '2026-10-01T00:00:00Z',
              days_remaining: 7,
            },
            latest_payment: {
              reference: 'SLG-7',
              status: 'paid',
              amount_kobo: 30000000,
            },
            attendance: {
              total_visits: 14,
              visits_this_month: 6,
              last_check_in: '2026-09-23T08:00:00Z',
            },
            upcoming_classes: [
              {
                booking_id: 1,
                booking_status: 'confirmed',
                title: 'Saturday Strength',
                trainer_name: 'Ada Coach',
                branch: 'Enugu Central',
                start_time: '2026-09-26T09:00:00Z',
              },
            ],
            payments: {
              total_paid_kobo: 30000000,
              recent: [
                { reference: 'SLG-7', status: 'paid', amount_kobo: 30000000 },
              ],
            },
            notifications: {
              unread_count: 1,
              items: [
                {
                  id: 1,
                  title: 'Class confirmed',
                  message: 'Your place is reserved.',
                  created_at: '2026-09-24T10:00:00Z',
                  read_at: null,
                },
              ],
            },
          })
        if (url.endsWith('/notifications/1/read'))
          return response({
            id: 1,
            status: 'read',
            read_at: new Date().toISOString(),
          })
        if (url.endsWith('/notifications/read-all'))
          return response({ status: 'read', updated: 1 })
        if (url.endsWith('/notifications/1'))
          return response({ status: 'deleted' })
        return { ok: false, status: 404, json: async () => ({}) }
      }),
    )

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    await waitFor(() =>
      expect(screen.getByText('Welcome, Ada Member')).toBeInTheDocument(),
    )
    expect(screen.getByLabelText('Digital membership card')).toHaveTextContent(
      'Core Plus',
    )
    expect(screen.getByText('Saturday Strength')).toBeInTheDocument()
    expect(screen.getByText('Class confirmed')).toBeInTheDocument()
    expect(screen.getByText('Book a class')).toBeInTheDocument()
    expect(screen.getAllByText('6').length).toBeGreaterThanOrEqual(1)
    expect(
      screen.getByRole('region', { name: 'Membership summary' }),
    ).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: 'Mark all as read' }),
    )
    await waitFor(() =>
      expect(screen.queryByText('1 unread')).not.toBeInTheDocument(),
    )
    await userEvent.click(
      screen.getByRole('button', { name: /Class confirmed/ }),
    )
    expect(
      screen.getByRole('dialog', { name: 'Class confirmed' }),
    ).toHaveTextContent('Your place is reserved.')
    await userEvent.click(
      screen.getByRole('button', { name: 'Delete notification' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Class confirmed' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('shows backend-calculated membership management details', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/auth/me'))
          return response({
            user: {
              id: 7,
              email: 'member@example.com',
              full_name: 'Ada Member',
              role: 'member',
            },
            expires_at: Date.now() / 1000 + 1800,
          })
        if (url.endsWith('/memberships/me'))
          return response({
            current: {
              id: 2,
              status: 'active',
              plan_id: 4,
              plan_name: 'Core Plus',
              start_date: '2026-09-01T00:00:00Z',
              end_date: '2026-10-01T00:00:00Z',
              home_branch: 'Enugu Central',
              access: {
                allowed: true,
                branch_scope: 'all',
                class_access: true,
                all_day_access: true,
              },
              freeze_benefit: {
                enabled: true,
                minimum_days: 2,
                maximum_days: 10,
              },
            },
            history: [],
            freeze_requests: [],
            available_plans: [
              {
                id: 5,
                name: 'Premium',
                price_kobo: 4000000,
                duration_days: 30,
              },
            ],
          })
        return { ok: false, status: 404, json: async () => ({}) }
      }),
    )

    render(
      <MemoryRouter initialEntries={['/membership']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Manage your membership' }),
      ).toBeInTheDocument(),
    )
    expect(screen.getByText('Core Plus')).toBeInTheDocument()
    expect(screen.getByText('Allowed')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Renew membership' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Submit freeze request' }),
    ).toBeInTheDocument()
  })
})
