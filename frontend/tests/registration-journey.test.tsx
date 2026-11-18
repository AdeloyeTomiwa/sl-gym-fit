import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../src/routes/app-routes'

const catalog = {
  branches: [
    {
      id: 1,
      name: 'Enugu Central',
      city: 'Enugu',
      state: 'Enugu',
      country_code: 'NG',
      address: '1 Okpara Avenue',
      phone: null,
      opening_hours: {},
      facilities: [],
    },
  ],
  plans: [
    {
      id: 2,
      name: 'Starter',
      price_kobo: 2500000,
      joining_fee_kobo: 100000,
      duration_days: 30,
      booking_limit_per_week: 3,
      guest_passes_per_month: 0,
      freeze_enabled: false,
      class_access: true,
      all_day_access: true,
      branch_scope: 'single',
      branch_ids: [1],
    },
  ],
  classes: [],
  trainers: [],
}
const response = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
})
afterEach(() => vi.unstubAllGlobals())

describe('Member registration journey', () => {
  it('requires a signed-in member to confirm the Paystack email', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/public/catalog')) return response(catalog)
        if (url.endsWith('/auth/me'))
          return response({
            user: {
              id: 9,
              email: 'chosen@example.com',
              full_name: 'Chosen Member',
              role: 'member',
              managed_branch_id: null,
            },
            expires_at: Date.now() / 1000 + 1800,
          })
        return response({}, 404)
      }),
    )
    render(
      <MemoryRouter initialEntries={['/join?branch=1&plan=2']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    await waitFor(() =>
      expect(screen.getByLabelText(/^Paystack receipt email/)).toHaveValue(
        'chosen@example.com',
      ),
    )
    expect(
      screen.getByRole('button', { name: 'Confirm email and continue' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Use another account' }),
    ).toBeInTheDocument()
  })

  it('moves from branch and plan through account, profile and database-priced review', async () => {
    let signedIn = false
    const fetch = vi.fn(async (url: string, options?: RequestInit) => {
      if (url.endsWith('/public/catalog')) return response(catalog)
      if (url.endsWith('/auth/register')) return response({ id: 9 }, 201)
      if (url.endsWith('/auth/login')) {
        signedIn = true
        return response({ access_token: 'token' })
      }
      if (url.endsWith('/auth/me'))
        return signedIn
          ? response({
              user: {
                id: 9,
                email: 'member@example.com',
                full_name: 'New Member',
                role: 'member',
                managed_branch_id: null,
              },
              expires_at: Date.now() / 1000 + 1800,
            })
          : response({}, 401)
      if (url.endsWith('/members/me/profile') && options?.method === 'PUT')
        return response({ membership_number: 'SLG-000009' })
      return response({}, 404)
    })
    vi.stubGlobal('fetch', fetch)
    render(
      <MemoryRouter initialEntries={['/join']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    await userEvent.click(
      await screen.findByRole('button', { name: 'Choose Enugu Central' }),
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Choose Starter' }),
    )
    await userEvent.type(screen.getByLabelText(/^Full name/), 'New Member')
    await userEvent.type(screen.getByLabelText(/^Email/), 'member@example.com')
    await userEvent.type(screen.getByLabelText(/^Password/), 'securepass123')
    await userEvent.click(screen.getByLabelText(/I agree to the Terms/i))
    await userEvent.click(
      screen.getByRole('button', { name: 'Create account and continue' }),
    )
    await userEvent.type(
      await screen.findByLabelText(/^Phone/),
      '+2348012345678',
    )
    await userEvent.type(screen.getByLabelText(/^Date of birth/), '1995-05-10')
    await userEvent.type(
      screen.getByLabelText(/^Emergency contact name/),
      'Ada Contact',
    )
    await userEvent.type(
      screen.getByLabelText(/^Emergency contact phone/),
      '+2348098765432',
    )
    await userEvent.type(
      screen.getByLabelText(/^Fitness goals/),
      'Build strength',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Review order' }))
    expect(await screen.findByText('₦26,000')).toBeInTheDocument()
    const profileRequest = fetch.mock.calls.find(([url]) =>
      String(url).endsWith('/members/me/profile'),
    )
    expect(JSON.parse(String(profileRequest?.[1]?.body))).toMatchObject({
      preferred_branch_id: 1,
    })
  }, 10000)

  it('verifies a successful Paystack return and shows the member dashboard prompt', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/auth/me'))
          return response({
            user: {
              id: 9,
              email: 'member@example.com',
              full_name: 'New Member',
              role: 'member',
              managed_branch_id: null,
            },
            expires_at: Date.now() / 1000 + 1800,
          })
        if (url.includes('/payments/') && url.endsWith('/verify'))
          return response({ status: 'paid' })
        if (url.endsWith('/members/me/dashboard'))
          return response({
            profile: {
              membership_number: 'SLG-000009',
              phone: '+2348012345678',
              preferred_branch: 'Enugu Central',
              fitness_goals: 'Build strength',
            },
            membership: {
              status: 'active',
              plan_name: 'Starter',
              home_branch: 'Enugu Central',
              start_date: '2026-09-24T12:00:00Z',
              end_date: '2026-10-24T12:00:00Z',
            },
            latest_payment: {
              reference: 'paystack-reference',
              status: 'paid',
              amount_kobo: 2600000,
            },
          })
        return response({}, 404)
      }),
    )
    render(
      <MemoryRouter
        initialEntries={['/payment/verify?reference=paystack-reference']}
      >
        <AppRoutes />
      </MemoryRouter>,
    )
    expect(await screen.findByText('Payment successful')).toBeInTheDocument()
    expect(
      (await screen.findAllByText('Starter')).length,
    ).toBeGreaterThanOrEqual(1)
  })

  it('shows a pending payment without opening the dashboard', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/auth/me'))
          return response({
            user: {
              id: 9,
              email: 'member@example.com',
              full_name: 'New Member',
              role: 'member',
              managed_branch_id: null,
            },
            expires_at: Date.now() / 1000 + 1800,
          })
        if (url.includes('/payments/') && url.endsWith('/verify'))
          return response({ status: 'pending' })
        return response({}, 404)
      }),
    )
    render(
      <MemoryRouter initialEntries={['/payment/verify?reference=pending-ref']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    expect(
      await screen.findByText(/payment is still pending/i),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Retry verification' }),
    ).toBeInTheDocument()
  })
})
