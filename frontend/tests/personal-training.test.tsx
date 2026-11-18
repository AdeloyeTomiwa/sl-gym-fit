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
const catalog = {
  branches: [{ id: 2, name: 'Abuja Central' }],
  plans: [],
  classes: [],
  trainers: [
    {
      id: 4,
      name: 'Coach Tola',
      branch_name: 'Abuja Central',
      availability: [],
    },
  ],
}

afterEach(() => vi.unstubAllGlobals())

describe('Personal training', () => {
  it('allows a member to book a trainer', async () => {
    const fetch = vi.fn(async (url: string, options?: RequestInit) => {
      if (url.endsWith('/auth/me'))
        return response({
          user: {
            id: 7,
            full_name: 'Member',
            email: 'member@example.com',
            role: 'member',
          },
          expires_at: Date.now() / 1000 + 1800,
        })
      if (url.endsWith('/public/catalog')) return response(catalog)
      if (
        url.endsWith('/personal-training/sessions') &&
        options?.method === 'POST'
      )
        return response({ id: 8 }, 201)
      if (url.endsWith('/personal-training/sessions'))
        return response({ items: [] })
      return response({}, 404)
    })
    vi.stubGlobal('fetch', fetch)
    render(
      <MemoryRouter initialEntries={['/personal-training/book']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    await screen.findByRole('heading', { name: 'Book personal training' })
    await userEvent.selectOptions(screen.getByLabelText(/^Trainer/), '4')
    await userEvent.selectOptions(screen.getByLabelText(/^Branch/), '2')
    fireEvent.change(screen.getByLabelText(/^Starts/), {
      target: { value: '2030-10-02T10:00' },
    })
    fireEvent.change(screen.getByLabelText(/^Ends/), {
      target: { value: '2030-10-02T11:00' },
    })
    await userEvent.click(screen.getByRole('button', { name: 'Book session' }))
    await waitFor(() =>
      expect(
        screen.getByText('Your personal training session is booked.'),
      ).toBeInTheDocument(),
    )
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/personal-training\/sessions$/),
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('shows profile, availability and schedule to a trainer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/auth/me'))
          return response({
            user: {
              id: 9,
              full_name: 'Coach Tola',
              email: 'coach@example.com',
              role: 'trainer',
            },
            expires_at: Date.now() / 1000 + 1800,
          })
        if (url.endsWith('/trainers/me/profile'))
          return response({
            name: 'Coach Tola',
            branch_name: 'Abuja Central',
            bio: 'Coach',
            specialties: ['Strength'],
            certifications: ['CPT'],
            availability: [
              { weekday: 0, start_time: '09:00', end_time: '13:00' },
            ],
          })
        if (url.endsWith('/personal-training/sessions'))
          return response({ items: [] })
        return response({}, 404)
      }),
    )
    render(
      <MemoryRouter initialEntries={['/trainer']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    expect(
      await screen.findByRole('heading', { name: 'Welcome, Coach Tola' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Monday 09:00-13:00')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Personal training schedule' }),
    ).toBeInTheDocument()
  })

  it('stops loading and offers retry when initial member data fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/auth/me'))
          return response({
            user: {
              id: 7,
              full_name: 'Member',
              email: 'member@example.com',
              role: 'member',
            },
            expires_at: Date.now() / 1000 + 1800,
          })
        return response(
          { error: 'Training schedules are temporarily unavailable.' },
          503,
        )
      }),
    )
    render(
      <MemoryRouter initialEntries={['/personal-training/book']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    expect(
      await screen.findByRole('heading', {
        name: 'Personal training unavailable',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Training schedules are temporarily unavailable.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Loading personal training'),
    ).not.toBeInTheDocument()
  })
})
