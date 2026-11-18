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

describe('Membership plan administration', () => {
  it('submits the entered database price in kobo', async () => {
    const requests: Array<{ url: string; options?: RequestInit }> = []
    const fetch = vi.fn(async (url: string, options?: RequestInit) => {
      requests.push({ url, options })
      if (url.endsWith('/auth/me'))
        return response({
          user: {
            id: 1,
            email: 'admin@example.com',
            full_name: 'Admin',
            role: 'super_admin',
            managed_branch_id: null,
          },
          expires_at: Date.now() / 1000 + 1800,
        })
      if (url.endsWith('/plans') && options?.method === 'POST')
        return response({ id: 2 }, 201)
      if (url.endsWith('/plans')) return response({ items: [] })
      if (url.endsWith('/public/catalog'))
        return response({ branches: [], plans: [], classes: [], trainers: [] })
      return response({}, 404)
    })
    vi.stubGlobal('fetch', fetch)
    render(
      <MemoryRouter initialEntries={['/admin/plans']}>
        <AppRoutes />
      </MemoryRouter>,
    )
    await userEvent.click(
      await screen.findByRole('button', { name: 'Create plan' }),
    )
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Plan name', hidden: true }),
      'Student Flex',
    )
    await userEvent.type(
      screen.getByRole('spinbutton', { name: 'Price (NGN)', hidden: true }),
      '12500',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Save plan', hidden: true }),
    )
    await waitFor(() =>
      expect(requests.some((item) => item.options?.method === 'POST')).toBe(
        true,
      ),
    )
    const post = requests.find((item) => item.options?.method === 'POST')
    expect(JSON.parse(String(post?.options?.body))).toMatchObject({
      name: 'Student Flex',
      price_kobo: 1250000,
    })
  })
})
