import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import type { User, AuthState } from '../types'
import { login as apiLogin, register as apiRegister, logout as apiLogout } from '../lib/api/auth'
import { supabase, supabaseUserToUser } from '../lib/api/supabase'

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
 * Map a Supabase session to our internal User type.
 */
function sessionToUser(session: { user: Parameters<typeof supabaseUserToUser>[0]; access_token: string }): { user: User; token: string } {
  return {
    user: supabaseUserToUser(session.user),
    token: session.access_token,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'idle' })

  /**
   * Refresh: get current user/session from Supabase.
   * If there's a valid session → authenticated, otherwise → unauthenticated.
   * Called once on mount.
   */
  const refresh = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        setState({ status: 'authenticated', ...sessionToUser(session) })
      } else {
        setState({ status: 'unauthenticated' })
      }
    } catch {
      setState({ status: 'unauthenticated' })
    }
  }, [])

  // On mount: check for an existing session
  useEffect(() => {
    refresh()
  }, [refresh])

  // Listen for auth state changes — handles token refresh, sign-out from another device, F5 persistence
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setState({ status: 'authenticated', ...sessionToUser(session) })
      } else {
        setState({ status: 'unauthenticated' })
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    setState({ status: 'loading' })
    try {
      const result = await apiLogin(email, password)
      setState({ status: 'authenticated', user: result.user, token: result.token })
    } catch (err) {
      // error message is already translated in auth.ts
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
      const result = await apiRegister(email, password, name)
      setState({ status: 'authenticated', user: result.user, token: result.token })
    } catch (err) {
      if (err instanceof Error) {
        setState({ status: 'conflict', message: err.message })
      } else {
        setState({ status: 'conflict', message: 'Произошла ошибка. Попробуйте снова.' })
      }
      throw err
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await apiLogout()
    } catch {
      // Ignore logout errors — still clear state
    }
    setState({ status: 'unauthenticated' })
  }, [])

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}
