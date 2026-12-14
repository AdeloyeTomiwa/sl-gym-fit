// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { usePublicCatalog } from '../../hooks/use-public-catalog'
import { LandingPage } from './landing-page'

vi.mock('../../hooks/use-public-catalog', () => ({
  usePublicCatalog: vi.fn(),
}))

const catalogState = {
  loading: false,
  error: '',
  reload: vi.fn(),
  data: {
    branches: [
      {
        id: 1,
        name: 'Abuja Central',
        city: 'Abuja',
        state: 'FCT',
        country_code: 'NG',
        address: 'Central District',
        phone: null,
        opening_hours: {},
        facilities: ['Strength floor'],
      },
    ],
    plans: [
      {
        id: 1,
        name: 'Monthly',
        price_kobo: 5000000,
        joining_fee_kobo: 0,
        duration_days: 30,
        booking_limit_per_week: 3,
        guest_passes_per_month: 0,
        freeze_enabled: false,
        class_access: true,
        all_day_access: true,
        branch_scope: 'all',
        branch_ids: [],
      },
    ],
    classes: [
      {
        id: 8,
        title: 'Strength Circuit',
        trainer_name: 'Ada Coach',
        branch_id: 1,
        branch_name: 'Abuja Central',
        start_time: '2026-10-03T08:00:00Z',
        end_time: null,
        capacity: 18,
      },
    ],
    trainers: [],
  },
}

describe('LandingPage', () => {
  beforeEach(() => {
    vi.mocked(usePublicCatalog).mockReturnValue(catalogState)
  })

  it('presents the redesigned homepage with live catalogue content', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Train hard. Live strong.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Strength Circuit')).toBeInTheDocument()
    expect(screen.getByText('Led by Ada Coach')).toBeInTheDocument()
    expect(screen.getByText('18 places')).toBeInTheDocument()
    expect(screen.getByText('Memberships from')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Find a gym close to you' }),
    ).toBeInTheDocument()

    const heroImage = screen.getByAltText(
      'Man holding a medicine ball in a deep squat on a large training floor',
    )
    expect(heroImage).toHaveAttribute(
      'src',
      '/images/hero-training-ground.webp',
    )
    expect(
      screen.getByAltText(
        'Members lifting on an open gym floor with racks and platforms',
      ),
    ).toHaveAttribute('src', '/images/location-floor.webp')
    expect(
      screen.getByAltText(
        'Coach encouraging a woman through a dumbbell exercise',
      ),
    ).toHaveAttribute('loading', 'lazy')
  })

  it('never shows the same photograph twice on the homepage', () => {
    const { container } = render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )
    const sources = [...container.querySelectorAll('img')].map((img) =>
      img.getAttribute('src'),
    )
    expect(sources.length).toBeGreaterThanOrEqual(8)
    expect(new Set(sources).size).toBe(sources.length)
  })

  it('opens a city to list its branches and closes it again', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )
    const city = screen.getByRole('button', { name: 'Abuja' })
    expect(city).toHaveAttribute('aria-expanded', 'false')
    await user.click(city)
    expect(city).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('link', { name: /Abuja Central/ })).toHaveAttribute(
      'href',
      '/branches/1',
    )
    await user.keyboard('{Escape}')
    expect(city).toHaveAttribute('aria-expanded', 'false')
  })

  it('moves between hero slides and hides the inactive ones', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )
    const slides = screen.getAllByRole('group', { hidden: true })
    expect(slides[0]).toHaveAttribute('aria-hidden', 'false')
    expect(slides[1]).toHaveAttribute('aria-hidden', 'true')
    await user.click(screen.getByRole('button', { name: 'Next slide' }))
    expect(slides[0]).toHaveAttribute('aria-hidden', 'true')
    expect(slides[1]).toHaveAttribute('aria-hidden', 'false')
    await user.click(screen.getByRole('button', { name: 'Previous slide' }))
    expect(slides[0]).toHaveAttribute('aria-hidden', 'false')
  })
})
