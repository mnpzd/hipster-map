// @vitest-environment jsdom
/**
 * Tests for LoginPage — mode switch, field visibility, error handling.
 *
 * Catches:
 * - Name field not showing/hiding on mode switch
 * - Error not clearing on mode switch
 * - Wrong submit button text
 * - Disabled button during processing
 * - Password field attributes wrong
 *
 * Required packages: vitest, @testing-library/react
 */
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { LoginPage } from './LoginPage'
import * as AuthContext from '../context/AuthContext'

// Suppress double-mount logs
vi.spyOn(console, 'error').mockImplementation(() => {})

// Mock useAuth
const mockLogin = vi.fn().mockResolvedValue(undefined)
const mockRegister = vi.fn().mockResolvedValue(undefined)
const mockLogout = vi.fn()
const mockRefresh = vi.fn().mockResolvedValue(undefined)

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    login: mockLogin,
    register: mockRegister,
    logout: mockLogout,
    refresh: mockRefresh,
    status: 'unauthenticated' as const,
  }),
}))

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Clear localStorage for each test
    localStorage.clear()
  })

  // ---- Default state (login mode) ----

  describe('initial state', () => {
    it('shows login title', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      expect(screen.getByText('Вход')).toBeInTheDocument()
    })

    it('shows submit button as "Войти"', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      expect(screen.getByRole('button', { name: /Войти/i })).toBeInTheDocument()
    })

    it('does NOT show the name field in login mode', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      expect(screen.queryByLabelText(/Имя/i)).not.toBeInTheDocument()
    })

    it('shows "Нет аккаунта?" and "Зарегистрироваться"', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      expect(screen.getByText('Нет аккаунта?')).toBeInTheDocument()
      expect(screen.getByText('Зарегистрироваться')).toBeInTheDocument()
    })

    it('has email field with type="email"', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      const emailInput = screen.getByLabelText(/Email/i)
      expect(emailInput).toHaveAttribute('type', 'email')
    })

    it('has password field with autoComplete="current-password"', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      const passInput = screen.getByLabelText(/Пароль/i)
      expect(passInput).toHaveAttribute('autocomplete', 'current-password')
    })

    it('has password field with minLength={6}', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      const passInput = screen.getByLabelText(/Пароль/i)
      expect(passInput).toHaveAttribute('minlength', '6')
    })
  })

  // ---- Registration mode ----

  describe('register mode', () => {
    it('switches to register when clicking "Зарегистрироваться"', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      fireEvent.click(screen.getByText('Зарегистрироваться'))
      expect(screen.getByText('Регистрация')).toBeInTheDocument()
    })

    it('shows name field in register mode', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      fireEvent.click(screen.getByText('Зарегистрироваться'))
      expect(screen.getByLabelText(/Имя/i)).toBeInTheDocument()
    })

    it('shows password hint in register mode', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      fireEvent.click(screen.getByText('Зарегистрироваться'))
      expect(screen.getByText('Минимум 6 символов')).toBeInTheDocument()
    })

    it('changes submit button to "Создать аккаунт"', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      fireEvent.click(screen.getByText('Зарегистрироваться'))
      expect(screen.getByRole('button', { name: /Создать аккаунт/i })).toBeInTheDocument()
    })

    it('has password autoComplete="new-password" in register mode', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      fireEvent.click(screen.getByText('Зарегистрироваться'))
      const passInput = screen.getByLabelText(/Пароль/i)
      expect(passInput).toHaveAttribute('autocomplete', 'new-password')
    })

    it('switches back to login when clicking "Войти"', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      fireEvent.click(screen.getByText('Зарегистрироваться'))
      fireEvent.click(screen.getByText('Войти'))
      expect(screen.getByText('Вход')).toBeInTheDocument()
    })

    it('hides name field after switching back to login', () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      fireEvent.click(screen.getByText('Зарегистрироваться'))
      fireEvent.click(screen.getByText('Войти'))
      expect(screen.queryByLabelText(/Имя/i)).not.toBeInTheDocument()
    })
  })

  // ---- Error handling ----

  describe('errors', () => {
    it('shows error when login fails', async () => {
      mockLogin.mockRejectedValueOnce(new Error('Неверный пароль'))
      render(<LoginPage initialStatus="unauthenticated" />)

      fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'test@example.com' } })
      fireEvent.change(screen.getByLabelText(/Пароль/i), { target: { value: 'pass123' } })
      fireEvent.click(screen.getByRole('button', { name: /Войти/i }))

      await new Promise((r) => setTimeout(r, 0))
      expect(screen.getByRole('alert')).toHaveTextContent('Неверный пароль')
    })

    it('shows generic error when register fails with non-Error', async () => {
      mockRegister.mockRejectedValueOnce('string error')
      render(<LoginPage initialStatus="unauthenticated" />)

      fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'test@example.com' } })
      fireEvent.change(screen.getByLabelText(/Пароль/i), { target: { value: 'pass123' } })
      fireEvent.click(screen.getByText('Зарегистрироваться'))
      fireEvent.click(screen.getByRole('button', { name: /Создать аккаунт/i }))

      await new Promise((r) => setTimeout(r, 0))
      expect(screen.getByRole('alert')).toHaveTextContent('Произошла ошибка. Попробуйте снова.')
    })

    it('clears error on mode switch', async () => {
      mockLogin.mockRejectedValueOnce(new Error('Some error'))
      render(<LoginPage initialStatus="unauthenticated" />)

      fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'test@example.com' } })
      fireEvent.change(screen.getByLabelText(/Пароль/i), { target: { value: 'pass123' } })
      fireEvent.click(screen.getByRole('button', { name: /Войти/i }))

      await new Promise((r) => setTimeout(r, 0))
      expect(screen.getByRole('alert')).toBeInTheDocument()

      // Switch mode
      fireEvent.click(screen.getByText('Зарегистрироваться'))
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  // ---- Login submit ----

  describe('submit', () => {
    it('calls login with email and password in login mode', async () => {
      render(<LoginPage initialStatus="unauthenticated" />)

      fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'test@example.com' } })
      fireEvent.change(screen.getByLabelText(/Пароль/i), { target: { value: 'pass123456' } })
      fireEvent.click(screen.getByRole('button', { name: /Войти/i }))

      expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'pass123456')
    })

    it('calls register with email, password and name in register mode', async () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      fireEvent.click(screen.getByText('Зарегистрироваться'))

      fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'test@example.com' } })
      fireEvent.change(screen.getByLabelText(/Пароль/i), { target: { value: 'pass123456' } })
      fireEvent.change(screen.getByLabelText(/Имя/i), { target: { value: 'John' } })
      fireEvent.click(screen.getByRole('button', { name: /Создать аккаунт/i }))

      expect(mockRegister).toHaveBeenCalledWith('test@example.com', 'pass123456', 'John')
    })

    it('does NOT pass name to register when name is empty', async () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      fireEvent.click(screen.getByText('Зарегистрироваться'))

      fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'test@example.com' } })
      fireEvent.change(screen.getByLabelText(/Пароль/i), { target: { value: 'pass123456' } })
      // Name field left empty
      fireEvent.click(screen.getByRole('button', { name: /Создать аккаунт/i }))

      // name || undefined → undefined when empty
      expect(mockRegister).toHaveBeenCalledWith('test@example.com', 'pass123456', undefined)
    })

    it('disables button during processing', async () => {
      const deferred = Promise.defer?.({}) ?? new Promise<void>(() => {})
      // eslint-disable-next-line @typescript-eslint/no-empty-function
      mockLogin.mockReturnValue(deferred as any)

      render(<LoginPage initialStatus="unauthenticated" />)

      fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'test@example.com' } })
      fireEvent.change(screen.getByLabelText(/Пароль/i), { target: { value: 'pass123456' } })
      fireEvent.click(screen.getByRole('button', { name: /Войти/i }))

      // Button text changes to "Подключаюсь..." and is disabled
      expect(screen.getByRole('button', { name: /Подключаюсь/i })).toBeDisabled()
    })
  })

  // ---- localStorage persistence ----

  describe('lastLoginEmail', () => {
    it('restores email from localStorage on mount', async () => {
      localStorage.setItem('lastLoginEmail', 'persisted@example.com')
      render(<LoginPage initialStatus="unauthenticated" />)
      const emailInput = screen.getByLabelText(/Email/i)
      expect(emailInput).toHaveValue('persisted@example.com')
    })

    it('saves email to localStorage on change', async () => {
      render(<LoginPage initialStatus="unauthenticated" />)
      fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'new@example.com' } })
      expect(localStorage.getItem('lastLoginEmail')).toBe('new@example.com')
    })
  })
})
