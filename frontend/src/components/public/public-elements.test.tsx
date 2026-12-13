// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PageIntro } from './public-elements'

describe('PageIntro', () => {
  it('renders meaningful page photography with accessible text', () => {
    render(
      <MemoryRouter initialEntries={['/plans']}>
        <PageIntro
          eyebrow="Memberships"
          title="Choose your plan"
          image="/images/plans-treadmill.webp"
          imageAlt="Man running on a treadmill in a gym with punch bags behind him"
        >
          Compare the current membership options.
        </PageIntro>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Choose your plan' }),
    ).toBeInTheDocument()
    expect(
      screen.getByAltText(
        'Man running on a treadmill in a gym with punch bags behind him',
      ),
    ).toHaveAttribute('src', '/images/plans-treadmill.webp')
  })
})
