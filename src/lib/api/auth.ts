import { supabase } from './supabase'
import { supabaseUserToUser } from './supabase'
import type { User } from '../../types'
import { ApiError } from './errors'

// ------------------------------------------------------------------
// Supabase error → user-friendly Russian message mapping
// ------------------------------------------------------------------

function mapAuthError(error: Error, mode: 'login' | 'register'): string {
  const msg = error.message || ''

  // Login-specific
  if (mode === 'login') {
    if (msg.includes('Invalid login credentials') || msg.includes('invalid credentials')) {
      return 'Неверный пароль'
    }
    if (msg.includes('Email not confirmed')) {
      return 'Email не подтверждён'
    }
    if (msg.includes('user not found') || msg.includes('User not found') || msg.includes('User with given credentials does not exist')) {
      return 'Пользователь не найден. Зарегистрируйтесь'
    }
    // Generic password/login errors
    if (msg.includes('password') || msg.includes('credentials')) {
      return 'Неверный пароль'
    }
  }

  // Register-specific
  if (mode === 'register') {
    if (msg.includes('already registered') || msg.includes('already exists') || msg.includes('User already registered')) {
      return 'Пользователь с таким email уже существует'
    }
    if (msg.includes('too many requested') || msg.includes('rate limit')) {
      return 'Слишком много попыток. Подождите немного'
    }
  }

  // Generic fallback
  if (msg.includes('already') || msg.includes('exists') || msg.includes('taken')) {
    return 'Пользователь с таким email уже существует'
  }

  return error.message || 'Произошла ошибка'
}

// ------------------------------------------------------------------
// Auth functions — Supabase Auth
// ------------------------------------------------------------------

/**
 * Log in with email + password.
 * Supabase stores session in localStorage automatically.
 */
export async function login(email: string, password: string): Promise<{ user: User; token: string }> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    throw new ApiError(error.status ?? 401, mapAuthError(error, 'login'))
  }

  if (!data.session?.user) {
    throw new ApiError(500, 'Не удалось получить пользователя')
  }

  return {
    user: supabaseUserToUser(data.session.user),
    token: data.session.access_token,
  }
}

/**
 * Register a new account.
 * Supabase stores session in localStorage automatically.
 */
export async function register(email: string, password: string, name?: string): Promise<{ user: User; token: string }> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: name ? { name } : undefined,
    },
  })

  if (error) {
    throw new ApiError(error.status ?? 400, mapAuthError(error, 'register'))
  }

  if (!data.session?.user) {
    // signUp may succeed but not create a session immediately
    // if email confirmation is required — but we said confirmation is off
    throw new ApiError(500, 'Не удалось создать аккаунт')
  }

  return {
    user: supabaseUserToUser(data.session.user),
    token: data.session.access_token,
  }
}

/**
 * Log out — Supabase signs out and clears the session from localStorage.
 */
export async function logout(): Promise<void> {
  await supabase.auth.signOut()
}
