import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../src/routes/app-routes'
import { PlanCard } from '../src/components/public/public-elements'

const catalog = {
  branches: [
    {
      id: 1,
      name: 'Lekki',
      city: 'Lagos',
      address: '12 Admiralty Way',
      phone: '+2348000000000',
      opening_hours: { Monday: '6am-10pm' },
      facilities: ['Studio'],
    },
    {
      id: 2,
      name: 'Wuse',
      city: 'Abuja',
      address: '14 Aminu Kano Crescent',
      phone: null,
      opening_hours: {},
      facilities: [],
    },
  ],
  plans: [
    {
      id: 4,
      name: 'Momentum',
      price_kobo: 9000000,
      joining_fee_kobo: 0,
      duration_days: 90,
      booking_limit_per_week: 6,
      guest_passes_per_month: 1,
      freeze_enabled: true,
      class_access: true,
      all_day_access: true,
      branch_scope: 'all',
      branch_ids: [1, 2],
    },
  ],
  classes: [
    {
      id: 3,
      title: 'Pulse HIIT',
      trainer_name: 'Amara',
      branch_id: 1,
      branch_name: 'Lekki',
      start_time: '2026-10-01T18:00:00',
      end_time: null,
      capacity: 20,
    },
  ],
  trainers: [
    {
      id: 8,
      name: 'Amara Okeke',
      branch_id: 1,
      branch_name: 'Lekki',
      bio: 'Strength coach',
      certifications: [],
      specialties: ['Strength'],
      availability: [],
    },
  ],
}
const response = (body: unknown, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
})
function renderRoute(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
}
afterEach(() => vi.unstubAllGlobals())

describe('Public website', () => {
  it('uses the editorial design across information and contact pages', async () => {
    renderRoute('/about')
    expect(
      await screen.findByRole('heading', {
        name: 'Fitness built around real life.',
      }),
    ).toBeInTheDocument()
    expect(document.querySelector('.editorial-number-card')).toBeInTheDocument()

    cleanup()
    renderRoute('/personal-training')
    await screen.findByRole('heading', {
      name: 'A plan built around your goal.',
    })
    expect(document.querySelector('.editorial-steps-grid')).toBeInTheDocument()

    cleanup()
    renderRoute('/faq')
    await screen.findByRole('heading', {
      name: 'Everything you need before your first visit.',
    })
    expect(document.querySelector('.editorial-faq-list')).toBeInTheDocument()

    cleanup()
    renderRoute('/contact')
    await screen.findByRole('heading', { name: 'Let’s find your next step.' })
    expect(document.querySelectorAll('.editorial-contact-card')).toHaveLength(3)
  })

  it('uses editorial cards for live classes and trainers', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('/public/catalog') ? response(catalog) : response({}, 401),
      ),
    )

    renderRoute('/classes')
    expect(await screen.findByText('Pulse HIIT')).toBeInTheDocument()
    expect(document.querySelector('.editorial-class-card')).toBeInTheDocument()

    cleanup()
    renderRoute('/trainers')
    expect(await screen.findByText('Amara Okeke')).toBeInTheDocument()
    expect(
      document.querySelector('.editorial-trainer-card'),
    ).toBeInTheDocument()
  })

  it('presents the redesigned homepage with real catalogue totals', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('/public/catalog') ? response(catalog) : response({}, 401),
      ),
    )

    renderRoute('/')

    expect(
      screen.getByRole('heading', { name: 'Stronger starts with showing up.' }),
    ).toBeInTheDocument()
    const totals = await screen.findByRole('region', {
      name: 'Current gym catalogue',
    })
    expect(within(totals).getByText('2')).toBeInTheDocument()
    expect(within(totals).getAllByText('1')).toHaveLength(3)
    expect(
      screen.getByRole('link', { name: /Start your membership/ }),
    ).toHaveAttribute('href', '/plans')
  })

  it('keeps the featured-plan marker compact and separate from shared badges', () => {
    render(
      <MemoryRouter>
        <PlanCard plan={catalog.plans[0]} featured />
      </MemoryRouter>,
    )

    const marker = screen.getByText('Most popular')
    expect(marker).toHaveClass('plan-featured-label')
    expect(marker.closest('section')).toHaveClass('plan-card-featured')
  })

  it('loads live branch data and filters by city', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('/public/catalog') ? response(catalog) : response({}, 401),
      ),
    )
    renderRoute('/branches')
    expect(
      await screen.findByRole('heading', { name: 'Lekki' }),
    ).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText(/^City/), 'Abuja')
    expect(
      screen.queryByRole('heading', { name: 'Lekki' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Wuse' })).toBeInTheDocument()
  })

  it('shows catalog details and preserves plan intent in registration', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('/public/catalog') ? response(catalog) : response({}, 401),
      ),
    )
    renderRoute('/plans')
    expect(
      await screen.findByRole('heading', { name: 'Momentum' }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Choose Momentum' }))
    expect(
      await screen.findByRole('heading', { name: 'Complete your membership' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Choose Lekki' }),
    ).toBeInTheDocument()
  })

  it('shows branch classes and trainers on the detail page', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('/public/catalog') ? response(catalog) : response({}, 401),
      ),
    )
    renderRoute('/branches/1')
    expect(
      await screen.findByRole('heading', { name: 'Lekki' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Pulse HIIT')).toBeInTheDocument()
    expect(screen.getByText('Amara Okeke')).toBeInTheDocument()
  })
})
