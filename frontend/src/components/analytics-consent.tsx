import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

const consentKey = 'slgymfit_analytics_consent'
const configuredMeasurementId = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim()
type Consent = 'granted' | 'denied' | null
const publicPaths = new Set([
  '/',
  '/about',
  '/branches',
  '/plans',
  '/classes',
  '/trainers',
  '/personal-training',
  '/faq',
  '/contact',
  '/join',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/privacy',
  '/terms',
  '/cookies',
  '/refund-policy',
])

declare global {
  interface Window {
    dataLayer?: unknown[][]
    gtag?: (...args: unknown[]) => void
  }
}

function readConsent(): Consent {
  const stored = window.localStorage.getItem(consentKey)
  return stored === 'granted' || stored === 'denied' ? stored : null
}

function loadAnalytics(measurementId: string) {
  if (!measurementId || document.getElementById('google-analytics-script')) return
  window.dataLayer = window.dataLayer ?? []
  window.gtag = (...args: unknown[]) => window.dataLayer?.push(args)
  window.gtag('js', new Date())
  window.gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  })
  window.gtag('config', measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  })
  const script = document.createElement('script')
  script.id = 'google-analytics-script'
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
  document.head.appendChild(script)
}

export function AnalyticsConsent({
  measurementId = configuredMeasurementId,
}: {
  measurementId?: string
}) {
  const { pathname } = useLocation()
  const [consent, setConsent] = useState<Consent>(() => readConsent())
  const [settingsOpen, setSettingsOpen] = useState(consent === null)

  useEffect(() => {
    if (consent !== 'granted' || !measurementId) return
    loadAnalytics(measurementId)
    if (!publicPaths.has(pathname) && !/^\/branches\/\d+$/.test(pathname)) return
    window.gtag?.('event', 'page_view', {
      page_location: `${window.location.origin}${pathname}`,
      page_path: pathname,
      page_title: document.title,
    })
  }, [consent, measurementId, pathname])

  if (!measurementId) return null

  function choose(value: Exclude<Consent, null>) {
    window.localStorage.setItem(consentKey, value)
    setConsent(value)
    setSettingsOpen(false)
  }

  return (
    <>
      {settingsOpen && (
        <section
          aria-label="Analytics cookie choices"
          aria-live="polite"
          className="analytics-consent"
        >
          <div>
            <strong>Help us improve SL Gym/FIT</strong>
            <p>
              With your permission, Google Analytics measures visits and page
              use. It stays off unless you accept. Advertising tracking is not
              used. Read our <a href="/cookies">Cookie policy</a>.
            </p>
          </div>
          <div className="analytics-consent-actions">
            <button type="button" onClick={() => choose('denied')}>
              Reject analytics
            </button>
            <button
              className="analytics-consent-accept"
              type="button"
              onClick={() => choose('granted')}
            >
              Accept analytics
            </button>
          </div>
        </section>
      )}
      {!settingsOpen && (
        <button
          className="analytics-settings-button"
          type="button"
          onClick={() => setSettingsOpen(true)}
        >
          Cookie settings
        </button>
      )}
    </>
  )
}
