import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../src/routes/app-routes'

const admin = {
  id: 1,
  full_name: 'Owner Admin',
  email: 'owner@example.com',
  role: 'super_admin',
  managed_branch_id: null,
}
const response = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
})
afterEach(() => vi.unstubAllGlobals())

describe('Staff accounts', () => {
  it('lets a super admin create a staff sign-in without the console', async () => {
    const staff = [
      {
        id: 1,
        email: 'owner@example.com',
        full_name: 'Owner Admin',
        role: 'super_admin',
        is_active: true,
        branch_id: null,
        branch_name: null,
        created_at: null,
      },
    ]
    let posted: Record<string, unknown> | null = null
    const fetch = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/auth/me'))
        return response({ user: admin, expires_at: Date.now() / 1000 + 1800 })
      if (url.endsWith('/branches'))
        return response({ items: [{ id: 4, name: 'Lekki', city: 'Lagos' }] })
      if (url.endsWith('/admin/staff') && init?.method === 'POST') {
        posted = JSON.parse(String(init.body))
        staff.push({
          id: 2,
          email: 'bola@example.com',
          full_name: 'Bola Manager',
          role: 'branch_manager',
          is_active: true,
          branch_id: 4,
          branch_name: 'Lekki',
          created_at: null,
        })
        return response(staff[1], 201)
      }
      if (url.endsWith('/admin/staff')) return response({ items: staff })
      return response({ items: [] })
    })
    vi.stubGlobal('fetch', fetch)
    render(
      <MemoryRouter initialEntries={['/admin/staff']}>
        <AppRoutes />
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', { name: 'Staff accounts' }),
    ).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: 'Add staff member' }),
    )
    const dialog = screen.getByRole('dialog')
    await userEvent.type(
      within(dialog).getByLabelText(/Full name/),
      'Bola Manager',
    )
    await userEvent.type(
      within(dialog).getByLabelText(/Work email/),
      'bola@example.com',
    )
    await userEvent.selectOptions(within(dialog).getByLabelText(/^Branch/), '4')
    expect(
      (within(dialog).getByLabelText(/Temporary password/) as HTMLInputElement)
        .value.length,
    ).toBeGreaterThanOrEqual(12)
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Create account' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Staff account created' }),
    ).toBeInTheDocument()
    expect(posted).toMatchObject({
      full_name: 'Bola Manager',
      email: 'bola@example.com',
      role: 'branch_manager',
      branch_id: 4,
    })
    expect(await screen.findByText('Bola Manager')).toBeInTheDocument()
  })
})
