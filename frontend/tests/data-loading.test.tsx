import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { fetchJson } from '../src/lib/http-client'
import { usePlatformOverview } from '../src/hooks/use-platform-overview'
import { getPlatformOverview } from '../src/services/platform-overview-service'
import type { PlatformOverview } from '../src/types/platform'

const platformOverview: PlatformOverview = {
  generated_at: '2030-10-01T10:00:00',
  period: { month_start: '2030-10-01', currency: 'NGN' },
  metrics: {
    total_members: 20,
    active_memberships: 15,
    expired_memberships: 3,
    new_members: 2,
    revenue_kobo: 5000000,
    monthly_revenue_kobo: 1000000,
    attendance_today: 4,
    attendance_this_month: 25,
    upcoming_classes: 3,
    pending_freeze_requests: 1,
    payment_failures: 2,
  },
  branches: [],
  upcoming_classes: [],
  recent_members: [],
  revenue_trend: [],
}

vi.mock('../src/services/platform-overview-service', () => ({
  getPlatformOverview: vi.fn(),
}))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

describe('Native API requests', () => {
  it('uses the configured API URL and preserves authorization', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:5000/api/v1/')
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: 'ok' }),
    })
    vi.stubGlobal('fetch', fetch)
    await expect(
      fetchJson('/health', {
        headers: { Authorization: 'Bearer test-token' },
      }),
    ).resolves.toEqual({ status: 'ok' })
    const [url, options] = fetch.mock.calls[0]
    expect(url).toBe('http://localhost:5000/api/v1/health')
    expect(options.headers.get('Authorization')).toBe('Bearer test-token')
    expect(options.headers.get('Accept')).toBe('application/json')
    expect(options.signal).toBeDefined()
  })

  it('rejects HTTP errors instead of treating them as successful data', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 401 }),
    )
    await expect(fetchJson('/memberships')).rejects.toThrow(
      'Your session has expired. Please log in again.',
    )
  })

  it('shows a useful message when the backend cannot be reached', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
    )
    await expect(fetchJson('/memberships')).rejects.toThrow(
      'We could not reach the server. Check your connection and try again.',
    )
  })

  it('keeps a safe meaningful backend error message', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({
          error:
            'The database service is temporarily unavailable. Please try again shortly.',
        }),
      }),
    )
    await expect(fetchJson('/memberships')).rejects.toThrow(
      'The database service is temporarily unavailable. Please try again shortly.',
    )
  })
})

describe('Overview loading', () => {
  it('moves from loading to populated data without a query provider', async () => {
    vi.mocked(getPlatformOverview).mockResolvedValue(platformOverview)
    const { result } = renderHook(usePlatformOverview)
    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.data).toEqual(platformOverview))
    expect(result.current.isLoading).toBe(false)
    expect(result.current.isError).toBe(false)
  })

  it('exposes a failed load to the error screen', async () => {
    vi.mocked(getPlatformOverview).mockRejectedValue(new Error('Unavailable'))
    const { result } = renderHook(usePlatformOverview)
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.isLoading).toBe(false)
    expect(result.current.data).toBeUndefined()
  })
})
