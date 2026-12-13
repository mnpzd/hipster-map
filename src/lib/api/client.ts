/**
 * HTTP client — centralized fetch wrapper with token injection.
 * All API calls go through this module so token logic lives in one place.
 *
 * When no real backend URL is configured, all calls are routed to
 * the mock implementation in ./mock.ts so the app works offline.
 */

import * as mock from './mock'
import { ApiError } from './errors'

const RAW_URL = import.meta.env.VITE_API_URL
const API_BASE_URL = RAW_URL ?? ''

/**
 * Whether a real backend is configured and reachable.
 * If not, we use the mock implementation.
 */
export const USE_MOCK = API_BASE_URL === ''

/**
 * Attach auth token from localStorage (set by AuthContext).
 */
function getAuthHeaders(headers: Record<string, string> = {}): Record<string, string> {
  const token = localStorage.getItem('auth-token')
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  return headers
}

export async function request<T>(
  path: string,
  options: RequestInit & { json?: unknown } = {},
): Promise<T> {
  if (USE_MOCK) {
    const headers = getAuthHeaders(options.headers as Record<string, string>)
    return mock.mockRequest<T>(path, { ...options, headers })
  }

  const url = `${API_BASE_URL}${path}`

  const body: Record<string, unknown> = {}
  if (options.json) {
    body.body = JSON.stringify(options.json)
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(options.headers as Record<string, string>),
      ...options.headers,
    },
    ...body,
  })

  if (!response.ok) {
    const text = await response.text().catch(() => '')
    let detail = text
    try {
      const json = JSON.parse(text)
      detail = json.detail ?? json.message ?? text
    } catch {
      // plain text error
    }
    throw new ApiError(response.status, detail as string)
  }

  if (response.status === 204) {
    return undefined as unknown as T
  }

  return response.json()
}

export { API_BASE_URL }
