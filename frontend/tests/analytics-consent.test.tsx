import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AnalyticsConsent } from '../src/components/analytics-consent'

const measurementId = 'G-TEST123456'

describe('Analytics consent', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.getElementById('google-analytics-script')?.remove()
    delete window.gtag
    delete window.dataLayer
  })

  afterEach(() => {
    document.getElementById('google-analytics-script')?.remove()
  })

  it('does not load Google Analytics before the visitor accepts', () => {
    render(
      <MemoryRouter>
        <AnalyticsConsent measurementId={measurementId} />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('region', { name: 'Analytics cookie choices' }),
    ).toBeInTheDocument()
    expect(document.getElementById('google-analytics-script')).toBeNull()
  })

  it('keeps analytics disabled when the visitor rejects it', () => {
    render(
      <MemoryRouter>
        <AnalyticsConsent measurementId={measurementId} />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Reject analytics' }))

    expect(window.localStorage.getItem('slgymfit_analytics_consent')).toBe(
      'denied',
    )
    expect(document.getElementById('google-analytics-script')).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Cookie settings' }),
    ).toBeInTheDocument()
  })

  it('loads the configured tag only after acceptance', async () => {
    render(
      <MemoryRouter initialEntries={['/plans']}>
        <AnalyticsConsent measurementId={measurementId} />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Accept analytics' }))

    await waitFor(() =>
      expect(document.getElementById('google-analytics-script')).toHaveAttribute(
        'src',
        `https://www.googletagmanager.com/gtag/js?id=${measurementId}`,
      ),
    )
    expect(window.localStorage.getItem('slgymfit_analytics_consent')).toBe(
      'granted',
    )
    expect(window.dataLayer).toEqual(
      expect.arrayContaining([
        expect.arrayContaining(['config', measurementId]),
        expect.arrayContaining(['event', 'page_view']),
      ]),
    )
  })

  it('does not report private workspace routes', async () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AnalyticsConsent measurementId={measurementId} />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Accept analytics' }))

    await waitFor(() =>
      expect(document.getElementById('google-analytics-script')).not.toBeNull(),
    )
    expect(window.dataLayer).not.toEqual(
      expect.arrayContaining([expect.arrayContaining(['event', 'page_view'])]),
    )
  })
})
