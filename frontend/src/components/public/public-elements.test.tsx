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
        image="/images/nigerian-cardio-v2.webp"
        imageAlt="Black Nigerian members training on treadmills in a Lagos gym"
      >
        Compare the current membership options.
      </PageIntro>,
    )

    expect(
      screen.getByRole('heading', { name: 'Choose your plan' }),
    ).toBeInTheDocument()
    expect(
      screen.getByAltText(
        'Black Nigerian members training on treadmills in a Lagos gym',
      ),
    ).toHaveAttribute('src', '/images/nigerian-cardio-v2.webp')
  })
})
