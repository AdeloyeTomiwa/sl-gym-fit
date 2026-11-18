import { AppRoutes } from './routes/app-routes'
import { SeoManager } from './components/seo'
import { AnalyticsConsent } from './components/analytics-consent'

function App() {
  return (
    <>
      <SeoManager />
      <AppRoutes />
      <AnalyticsConsent />
    </>
  )
}

export default App
