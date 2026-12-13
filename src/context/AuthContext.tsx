import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import type { User, AuthState } from '../types'
import { login as apiLogin, register as apiRegister, logout as apiLogout, hasToken } from '../lib/api/auth'
import { request, USE_MOCK } from '../lib/api/client'
import * as mock from '../lib/api/mock'

type AuthContextValue = AuthState & {
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name?: string) => Promise<void>
  logout: () => void
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

/**
 * Validate the stored token by hitting /auth/me.
 * In mock mode, checks the token against _tokens map.
 */
async function validateToken(token: string): Promise<User | null> {
  if (USE_MOCK) {
    try {
      const result = await mock.mockRequest<{ user: User }>('/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })
      return result.user
    } catch {
      return null
    }
  }

  try {
    const data: { user: User } = await request('/auth/me')
    return data.user
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  const refresh = useCallback(async () => {
    if (!hasToken()) {
      setState({ status: 'unauthenticated' })
      return
    }
    const token = localStorage.getItem('auth-token')!
    const user = await validateToken(token)
    if (user) {
      setState({ status: 'authenticated', user, token })
    } else {
      apiLogout()
      setState({ status: 'unauthenticated' })
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const login = useCallback(async (email: string, password: string) => {
    setState({ status: 'loading' })
    try {
      const result = await apiLogin({ email, password })
      setState({ status: 'authenticated', user: result.user, token: result.token })
    } catch (err) {
      console.log('[AuthContext] login error:', err)
      if (err instanceof Error) {
        setState({ status: 'conflict', message: err.message })
      } else {
        setState({ status: 'conflict', message: 'Произошла ошибка. Попробуйте снова.' })
      }
      throw err
    }
  }, [])

  const register = useCallback(async (email: string, password: string, name?: string) => {
    setState({ status: 'loading' })
    try {
      const result = await apiRegister({ email, password, name })
      setState({ status: 'authenticated', user: result.user, token: result.token })
    } catch (err) {
      console.log('[AuthContext] register error:', err)
      if (err instanceof Error) {
        setState({ status: 'conflict', message: err.message })
      } else {
        setState({ status: 'conflict', message: 'Произошла ошибка. Попробуйте снова.' })
      }
      throw err
    }
  }, [])

  const logout = useCallback(() => {
    apiLogout()
    setState({ status: 'unauthenticated' })
  }, [])

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}
