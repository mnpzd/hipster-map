import { useState, useCallback, useRef, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'

type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated' | 'conflict'

const LAST_LOGIN_EMAIL_KEY = 'lastLoginEmail'

interface LoginPageProps {
  initialStatus: AuthStatus
}

export function LoginPage({ initialStatus }: LoginPageProps) {
  const { login, register, status } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')

  // Uncontrolled email field: stored in a ref, persisted to localStorage.
  // This avoids a React 19 bug where <input> loses its value when
  // the `disabled` attribute toggles during status transitions
  // (loading → conflict), which triggers a spurious onChange with an empty string.
  const emailRef = useRef('')
  const passwordRef = useRef('')
  const nameRef = useRef('')

  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Restore email from localStorage on mount (survives component remounts).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LAST_LOGIN_EMAIL_KEY)
      if (saved) {
        emailRef.current = saved
      }
    } catch { /* ignore */ }
  }, [])

  // Use the combined status from context (may be set externally)
  const effectiveStatus = status !== 'idle' ? status : initialStatus
  const isProcessing = effectiveStatus === 'loading'

  function handleSuccess() {
    // Clear persisted email on successful auth.
    try {
      localStorage.removeItem(LAST_LOGIN_EMAIL_KEY)
    } catch { /* ignore */ }
  }

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      const emailToUse = emailRef.current
      setError(null)

      try {
        if (mode === 'login') {
          await login(emailToUse, password)
        } else {
          await register(emailToUse, password, name || undefined)
        }
        handleSuccess()
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message)
        } else {
          setError('Произошла ошибка. Попробуйте снова.')
        }
      }
    },
    [mode, password, login, register, handleSuccess],
  )

  function handleSwitch() {
    const newMode = mode === 'login' ? 'register' : 'login'
    setMode(newMode)
    setError(null)
    // Keep email — user may be registering instead of logging in
    // Clear name and password only
    setName('')
    nameRef.current = ''
    setPassword('')
    passwordRef.current = ''
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1 className="login-title">
          {mode === 'login' ? 'Вход' : 'Регистрация'}
        </h1>

        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="field">
              <label className="field__label" htmlFor="login-name">
                Имя
              </label>
              <input
                id="login-name"
                className="field__input"
                value={name}
                onChange={(e) => {
                  nameRef.current = e.target.value
                  setName(e.target.value)
                }}
                placeholder="Как вас зовут?"
              />
            </div>
          )}

          <div className="field">
            <label className="field__label" htmlFor="login-email">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              className="field__input"
              defaultValue=""
              ref={(el) => {
                if (el && emailRef.current) {
                  el.value = emailRef.current
                }
              }}
              onChange={(e) => {
                const next = e.target.value
                emailRef.current = next
                try { localStorage.setItem(LAST_LOGIN_EMAIL_KEY, next) } catch { /* */ }
              }}
              required
              autoComplete="email"
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="login-password">
              Пароль
            </label>
            <input
              id="login-password"
              type="password"
              className="field__input"
              value={password}
              onChange={(e) => {
                passwordRef.current = e.target.value
                setPassword(e.target.value)
              }}
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={6}
            />
            {mode === 'register' && (
              <span className="field__hint">Минимум 6 символов</span>
            )}
          </div>

          <button
            type="submit"
            className="button button--primary"
            disabled={isProcessing}
          >
            {isProcessing ? 'Подключаюсь...' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
          </button>
        </form>

        <p className="login-switch">
          {mode === 'login' ? 'Нет аккаунта?' : 'Уже есть аккаунт?'}{' '}
          <button
            type="button"
            className="button button-link"
            onClick={handleSwitch}
            disabled={isProcessing}
          >
            {mode === 'login' ? 'Зарегистрироваться' : 'Войти'}
          </button>
        </p>
      </div>
    </div>
  )
}
