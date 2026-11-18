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
const gymClass = {
  id: 11,
  title: 'Strength Lab',
  trainer_name: 'Coach Ada',
  trainer_id: null,
  branch_id: 2,
  branch_name: 'Enugu Central',
  start_time: '2030-10-02T09:00:00Z',
  end_time: '2030-10-02T10:00:00Z',
  capacity: 12,
  confirmed_count: 11,
  available_spots: 1,
  booking_status: null,
  status: 'scheduled',
}

afterEach(() => vi.unstubAllGlobals())

describe('Class management', () => {
  it('allows a member to book from the live schedule', async () => {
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
      if (url.endsWith('/classes/11/bookings') && options?.method === 'POST')
        return response({ id: 1, status: 'confirmed' }, 201)
      if (url.endsWith('/classes/bookings/me')) return response({ items: [] })
      if (url.endsWith('/classes')) return response({ items: [gymClass] })
      return response({}, 404)
    })
    vi.stubGlobal('fetch', fetch)
    render(
      <MemoryRouter initialEntries={['/class-schedule']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    await userEvent.click(
      await screen.findByRole('button', { name: 'Book class' }),
    )
    await waitFor(() =>
      expect(screen.getByText('Your class is confirmed.')).toBeInTheDocument(),
    )
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/classes\/11\/bookings$/),
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('shows class scheduling controls to administrators', async () => {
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
          return response({
            branches: [{ id: 2, name: 'Enugu Central' }],
            trainers: [],
          })
        if (url.endsWith('/classes')) return response({ items: [gymClass] })
        return response({}, 404)
      }),
    )
    render(
      <MemoryRouter initialEntries={['/admin/classes']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    expect(
      await screen.findByRole('heading', { name: 'Schedule and capacity' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Create class' }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Edit class' }))
    expect(
      screen.getByRole('button', { name: 'Save class' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^Capacity/)).toHaveValue(12)
  })
})
