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

describe('Freeze request processing', () => {
  it('allows an administrator to review and approve a request', async () => {
    let reviewed = false
    const fetch = vi.fn(async (url: string, options?: RequestInit) => {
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
      if (url.endsWith('/freezes/12') && options?.method === 'PATCH') {
        reviewed = true
        return response({ status: 'approved' })
      }
      if (url.endsWith('/freezes'))
        return response({
          items: reviewed
            ? []
            : [
                {
                  id: 12,
                  member_name: 'Ada Member',
                  plan_name: 'Momentum',
                  branch: 'Abuja',
                  start_date: '2030-10-01',
                  end_date: '2030-10-05',
                  days: 5,
                  reason: 'Travel',
                  status: 'pending',
                  review_notes: null,
                  reviewed_by: null,
                  reviewed_at: null,
                  membership_end_date: '2030-12-01T00:00:00',
                  audit_history: [
                    {
                      action: 'membership.freeze_requested',
                      actor: 'Ada Member',
                      created_at: '2030-09-01T10:00:00',
                      metadata: {},
                    },
                  ],
                },
              ],
        })
      return response({}, 404)
    })
    vi.stubGlobal('fetch', fetch)
    render(
      <MemoryRouter initialEntries={['/admin/freeze-requests']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    expect(await screen.findByText('Ada Member')).toBeInTheDocument()
    expect(screen.getByText('Travel')).toBeInTheDocument()
    await userEvent.type(
      screen.getByLabelText('Review notes'),
      'Dates confirmed',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }))
    await waitFor(() =>
      expect(screen.getByText('Freeze request approved.')).toBeInTheDocument(),
    )
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/freezes\/12$/),
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          decision: 'approved',
          notes: 'Dates confirmed',
        }),
      }),
    )
  })
})
