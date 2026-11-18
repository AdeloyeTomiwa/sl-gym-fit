import { fetchJson } from '../lib/http-client'
import type { PlatformOverview } from '../types/platform'

export async function getPlatformOverview(): Promise<PlatformOverview> {
  return fetchJson<PlatformOverview>('/reports/overview')
}
