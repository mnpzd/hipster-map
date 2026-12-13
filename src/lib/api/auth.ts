import { request } from './client'
import type { User } from '../../types'

// ------------------------------------------------------------------
// Auth shapes
// ------------------------------------------------------------------

type LoginPayload = { email: string; password: string }
type RegisterPayload = { email: string; password: string; name?: string }

type AuthResponse = {
  user: User
  token: string
}

// ------------------------------------------------------------------
// Auth functions
// ------------------------------------------------------------------

/**
 * Log in with email + password.
 * Stores token in localStorage for the API client to use.
 */
export async function login(payload: LoginPayload): Promise<AuthResponse> {
  const result = await request<AuthResponse>('/auth/login', {
    method: 'POST',
    json: payload,
  })
  localStorage.setItem('auth-token', result.token)
  return result
}

/**
 * Register a new account.
 * Stores token in localStorage.
 */
export async function register(payload: RegisterPayload): Promise<AuthResponse> {
  const result = await request<AuthResponse>('/auth/register', {
    method: 'POST',
    json: payload,
  })
  localStorage.setItem('auth-token', result.token)
  return result
}

/**
 * Log out — remove stored token.
 */
export function logout(): void {
  localStorage.removeItem('auth-token')
}

/**
 * Check whether a token exists in localStorage (lightweight pre-check).
 * Does not validate the token with the server.
 */
export function hasToken(): boolean {
  return localStorage.getItem('auth-token') !== null
}
