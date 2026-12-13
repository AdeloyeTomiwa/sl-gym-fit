import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { PublicLayout } from '../src/layouts/public-layout'
import { ContactPage } from '../src/pages/public/content-pages'

function renderPublicLayout(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route element={<p>Page content</p>} path="*" />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('Shared site shell', () => {
  it('opens and closes the mobile navigation and keeps every primary link usable', async () => {
    renderPublicLayout()
    const menu = screen.getByRole('button', { name: 'Open menu' })

    expect(menu).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.queryByRole('navigation', { name: 'Mobile navigation' }),
    ).not.toBeInTheDocument()
    await userEvent.click(menu)
    expect(menu).toHaveAttribute('aria-expanded', 'true')
    expect(menu).toHaveAccessibleName('Close menu')
    expect(
      screen.getByRole('navigation', { name: 'Mobile navigation' }),
    ).toBeVisible()
    expect(screen.getAllByRole('link', { name: /SL Gym/i })[0]).toHaveAttribute(
      'href',
      '/',
    )

    const expectedDestinations = [
      '/branches',
      '/plans',
      '/classes',
      '/trainers',
      '/personal-training',
      '/about',
      '/faq',
      '/contact',
      '/login',
      '/register',
      '/privacy',
      '/terms',
      '/cookies',
      '/refund-policy',
    ]
    const destinations = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
    expectedDestinations.forEach((destination) =>
      expect(destinations).toContain(destination),
    )
  })

  it('shows current copyright and clickable support details', () => {
    renderPublicLayout()
    expect(
      screen.getByText(new RegExp(`© ${new Date().getFullYear()} SL Gym/FIT`)),
    ).toBeInTheDocument()
    const phoneLinks = screen.getAllByRole('link', { name: '+2349138508336' })
    expect(phoneLinks.length).toBeGreaterThan(0)
    phoneLinks.forEach((link) =>
      expect(link).toHaveAttribute('href', 'tel:+2349138508336'),
    )
    expect(
      screen.getByRole('link', { name: 'adeloyeoluwatomiwa@gmail.com' }),
    ).toHaveAttribute('href', 'mailto:adeloyeoluwatomiwa@gmail.com')
  })

  it('renders clickable email and phone details on the contact page', () => {
    render(
      <MemoryRouter>
        <ContactPage />
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('link', { name: 'adeloyeoluwatomiwa@gmail.com' }),
    ).toHaveAttribute('href', 'mailto:adeloyeoluwatomiwa@gmail.com')
    expect(
      screen.getByRole('link', { name: '+2349138508336' }),
    ).toHaveAttribute('href', 'tel:+2349138508336')
  })
})
