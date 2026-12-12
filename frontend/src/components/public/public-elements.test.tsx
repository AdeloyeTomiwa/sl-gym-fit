// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PageIntro } from './public-elements'

describe('PageIntro', () => {
  it('renders meaningful page photography with accessible text', () => {
    render(
      <PageIntro
        eyebrow="Memberships"
        title="Choose your plan"
        image="/images/cardio-treadmill.webp"
        imageAlt="Woman training on a treadmill in a row of cardio machines"
      >
        Compare the current membership options.
      </PageIntro>,
    )

    expect(
      screen.getByRole('heading', { name: 'Choose your plan' }),
    ).toBeInTheDocument()
    expect(
      screen.getByAltText(
        'Woman training on a treadmill in a row of cardio machines',
      ),
    ).toHaveAttribute('src', '/images/cardio-treadmill.webp')
  })
})
