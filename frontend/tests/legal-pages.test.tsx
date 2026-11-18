import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import {
  CookiePolicyPage,
  PrivacyPolicyPage,
  RefundPolicyPage,
  TermsPage,
} from '../src/pages/public/legal-pages'

describe('Legal information', () => {
  it.each([
    [PrivacyPolicyPage, 'Privacy policy'],
    [TermsPage, 'Terms and conditions'],
    [CookiePolicyPage, 'Cookie policy'],
    [RefundPolicyPage, 'Refund and cancellation policy'],
  ])(
    'renders one clear page heading and actionable contact details',
    (Page, heading) => {
      render(
        <MemoryRouter>
          <Page />
        </MemoryRouter>,
      )
      expect(
        screen.getByRole('heading', { level: 1, name: heading }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('link', { name: 'adeloyeoluwatomiwa@gmail.com' }),
      ).toHaveAttribute('href', 'mailto:adeloyeoluwatomiwa@gmail.com')
      expect(
        screen.getByRole('link', { name: '+2349138508336' }),
      ).toHaveAttribute('href', 'tel:+2349138508336')
    },
  )

  it('explains consent-controlled analytics and the absence of advertising tracking', () => {
    render(
      <MemoryRouter>
        <CookiePolicyPage />
      </MemoryRouter>,
    )
    expect(screen.getByText(/remains off until you select/i)).toBeInTheDocument()
    expect(
      screen.getByText(/advertising personalisation.*disabled/i),
    ).toBeInTheDocument()
  })
})
