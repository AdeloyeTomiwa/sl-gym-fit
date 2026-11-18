import { brand } from '../config/branding'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function fallbackMessage(status: number) {
  if (status === 400) return 'Check your details and try again.'
  if (status === 401) return 'Your session has expired. Please log in again.'
  if (status === 403) return 'You do not have permission to do that.'
  if (status === 404) return 'The requested information could not be found.'
  if (status === 409)
    return 'This action conflicts with an existing record. Refresh and try again.'
  if (status === 429)
    return 'Too many requests were made. Please wait a moment and try again.'
  if (status >= 500)
    return 'The service is temporarily unavailable. Please try again shortly.'
  return `The request could not be completed (${status}).`
}

// Native fetch keeps API calls aligned with the bootcamp's async JavaScript topics.
export async function fetchJson<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(
    /\/$/,
    '',
  )
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  headers.set('X-Platform-Client', brand.clientHeader)
  const csrf = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('csrf_access_token='))
    ?.split('=')[1]
  if (csrf) headers.set('X-CSRF-TOKEN', decodeURIComponent(csrf))
  if (options.body && !(options.body instanceof FormData))
    headers.set('Content-Type', 'application/json')
  let response: Response
  try {
    response = await fetch(`${baseUrl}/${path.replace(/^\//, '')}`, {
      credentials: 'same-origin',
      ...options,
      headers,
      signal: options.signal ?? AbortSignal.timeout(6000),
    })
  } catch (cause) {
    const timedOut =
      cause instanceof DOMException &&
      (cause.name === 'TimeoutError' || cause.name === 'AbortError')
    throw new ApiError(
      0,
      timedOut
        ? 'The request took too long. Please try again.'
        : 'We could not reach the server. Check your connection and try again.',
    )
  }
  if (!response.ok) {
    if (response.status === 401)
      window.dispatchEvent(new Event('session-expired'))
    let message = fallbackMessage(response.status)
    try {
      const body = await response.json()
      if (typeof body.error === 'string') message = body.error
      else if (typeof body.msg === 'string') message = body.msg
    } catch {
      /* Non-JSON errors use the understandable status fallback. */
    }
    throw new ApiError(response.status, message)
  }
  return response.json() as Promise<T>
}
