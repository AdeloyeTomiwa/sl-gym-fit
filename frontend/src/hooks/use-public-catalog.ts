import { useCallback, useEffect, useState } from 'react'
import { fetchJson } from '../lib/http-client'
import type { PublicCatalog } from '../types/public-catalog'

export function usePublicCatalog() {
  const [data, setData] = useState<PublicCatalog>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await fetchJson<PublicCatalog>('/public/catalog'))
    } catch {
      setError('We could not load the latest gym information.')
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Load the public API on mount.
    void load()
  }, [load])
  return { data, loading, error, reload: load }
}
