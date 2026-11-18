import { useEffect, useState } from 'react'
import { getPlatformOverview } from '../services/platform-overview-service'
import type { PlatformOverview } from '../types/platform'

export function usePlatformOverview() {
  const [data, setData] = useState<PlatformOverview>()
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    let active = true

    async function loadOverview() {
      try {
        const overview = await getPlatformOverview()
        if (active) setData(overview)
      } catch {
        if (active) setIsError(true)
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadOverview()
    return () => {
      active = false
    }
  }, [])

  return { data, isLoading, isError }
}
