// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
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

  it('presents the Nigerian editorial homepage with live catalogue content', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', {
        name: 'Stronger starts with showing up.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Strength Circuit')).toBeInTheDocument()
    expect(screen.getByText('Led by Ada Coach · 18 places')).toBeInTheDocument()
    expect(screen.getAllByText('Abuja Central')).toHaveLength(2)
    const heroImage = screen.getByAltText(
      'Black Nigerian woman strength training with dumbbells in a modern Lagos gym',
    )
    expect(heroImage).toHaveAttribute(
      'src',
      '/images/nigerian-strength-v2.webp',
    )
    expect(heroImage).toHaveClass('home-hero-athlete')
    expect(
      screen.getByAltText(
        'Modern Lagos gym interior with strength equipment, warm timber and tropical plants',
      ),
    ).toHaveAttribute('src', '/images/nigerian-gym-interior-v2.webp')
    expect(
      screen.getByAltText(
        'Black Nigerian trainer coaching a member through a dumbbell exercise',
      ),
    ).toHaveAttribute('loading', 'lazy')
  })
})
