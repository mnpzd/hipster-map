import { useState, useCallback, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'

type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated' | 'conflict'

interface LoginPageProps {
  initialStatus: AuthStatus
}

export function LoginPage({ initialStatus }: LoginPageProps) {
  const { login, register, status } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Use the combined status from context (may be set externally)
  const effectiveStatus = status !== 'idle' ? status : initialStatus
  const isProcessing = effectiveStatus === 'loading'

  // Restore last login email from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('lastLoginEmail')
      if (saved) {
        setEmail(saved)
      }
    } catch { /* ignore */ }
  }, [])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      setError(null)

      try {
        if (mode === 'login') {
          await login(email, password)
        } else {
          await register(email, password, name || undefined)
        }
        // Clear persisted email on successful auth
        try {
          localStorage.removeItem('lastLoginEmail')
        } catch { /* ignore */ }
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message)
        } else {
          setError('Произошла ошибка. Попробуйте снова.')
        }
      }
    },
    [mode, email, password, name, login, register],
  )

  function handleSwitch() {
    const newMode = mode === 'login' ? 'register' : 'login'
    setMode(newMode)
    setError(null)
    // Keep email — user may be registering instead of logging in
    // Clear name and password only
    setName('')
    setPassword('')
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
                onChange={(e) => setName(e.target.value)}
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
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                try { localStorage.setItem('lastLoginEmail', e.target.value) } catch { /* */ }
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
              onChange={(e) => setPassword(e.target.value)}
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
