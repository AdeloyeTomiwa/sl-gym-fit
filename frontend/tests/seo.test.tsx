import { afterEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { PublicBreadcrumbs, SeoManager } from '../src/components/seo'
import { NotFoundPage } from '../src/pages/not-found-page'
import { BrandWordmark } from '../src/components/brand-wordmark'

afterEach(() => {
  document.head
    .querySelectorAll('[data-test-seo]')
    .forEach((node) => node.remove())
})

describe('SEO and public navigation', () => {
  it('renders the shared SL Gym/FIT wordmark without the retired name', () => {
    render(<BrandWordmark />)
    expect(screen.getByText('SL Gym').closest('strong')).toHaveTextContent(
      /^SL Gym\/FIT$/,
    )
    expect(screen.getByText('SL Gym')).toBeInTheDocument()
    expect(screen.getByText('/FIT')).toBeInTheDocument()
    expect(screen.queryByText(/&Fit/i)).not.toBeInTheDocument()
  })

  it('sets unique public metadata, canonical and local-business schema', async () => {
    render(
      <MemoryRouter initialEntries={['/plans']}>
        <SeoManager />
      </MemoryRouter>,
    )

    await waitFor(() =>
      expect(document.title).toBe(
        'Gym Membership Plans and Prices | SL Gym/FIT',
      ),
    )
    expect(
      document.head.querySelector('meta[name="description"]'),
    ).toHaveAttribute('content', expect.stringContaining('membership plans'))
    expect(
      document.head.querySelector('link[rel="canonical"]'),
    ).toHaveAttribute('href', 'https://slgymfit.alwaysdata.net/plans')
    expect(
      document.head.querySelector('meta[property="og:image"]'),
    ).toHaveAttribute(
      'content',
      'https://slgymfit.alwaysdata.net/brand/sl-gym-social-share.png',
    )
    expect(
      document.getElementById('sl-gym-structured-data')?.textContent,
    ).toContain('LocalBusiness')
    expect(
      document.head.querySelector('meta[property="og:site_name"]'),
    ).toHaveAttribute('content', 'SL Gym/FIT')
  })

  it('publishes the preferred site name and brand aliases on the homepage', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <SeoManager />
      </MemoryRouter>,
    )

    await waitFor(() =>
      expect(
        document.getElementById('sl-gym-structured-data')?.textContent,
      ).toContain('WebSite'),
    )
    const schema = JSON.parse(
      document.getElementById('sl-gym-structured-data')?.textContent ?? '{}',
    )
    const website = schema['@graph'].find(
      (entry: { '@type': string }) => entry['@type'] === 'WebSite',
    )
    expect(website).toMatchObject({
      name: 'SL Gym/FIT',
      alternateName: expect.arrayContaining(['SLGYMFIT', 'SL Gym Fit']),
      url: 'https://slgymfit.alwaysdata.net/',
    })
  })

  it('marks authenticated pages as private to search engines', async () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <SeoManager />
      </MemoryRouter>,
    )
    await waitFor(() =>
      expect(
        document.head.querySelector('meta[name="robots"]'),
      ).toHaveAttribute('content', 'noindex, nofollow'),
    )
  })

  it('renders breadcrumbs and a useful custom 404 heading', () => {
    const { rerender } = render(
      <MemoryRouter initialEntries={['/contact']}>
        <PublicBreadcrumbs />
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('navigation', { name: 'Breadcrumb' }),
    ).toHaveTextContent('Home/Contact')
    rerender(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'This page has moved out of range.',
    )
  })

  it('publishes unique metadata for legal information', async () => {
    render(
      <MemoryRouter initialEntries={['/privacy']}>
        <SeoManager />
      </MemoryRouter>,
    )
    await waitFor(() =>
      expect(document.title).toBe('Privacy Policy | SL Gym/FIT'),
    )
    expect(
      document.head.querySelector('meta[name="description"]'),
    ).toHaveAttribute('content', expect.stringContaining('personal data'))
    expect(
      document.head.querySelector('link[rel="canonical"]'),
    ).toHaveAttribute('href', 'https://slgymfit.alwaysdata.net/privacy')
  })
})
