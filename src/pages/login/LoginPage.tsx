import { PasswordForm } from '../../features/auth/PasswordForm'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { login, message } from '../../shared/api/client'
import { Icon } from '../../shared/ui/Icon'
import projector from '../../shared/assets/images/projector-optoma.svg'
import cable from '../../shared/assets/images/hdmi-cable.svg'
import monitor from '../../shared/assets/images/monitor.svg'
import './login.css'

interface LoginPageProps {
  onSignIn: () => void
}

export function LoginPage({ onSignIn }: LoginPageProps) {
  const [forgot, setForgot] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    document.title = 'Вход | handoff'
    window.location.hash = '/login'
    headingRef.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
    function warn() {
      setNotice('Вы вышли на этом устройстве. Сервер не подтвердил завершение сеанса.')
    }
    window.addEventListener('handoff:logout-failed', warn)
    return () => window.removeEventListener('handoff:logout-failed', warn)
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) {
      return
    }
    const data = new FormData(event.currentTarget)
    setBusy(true)
    setNotice('')
    try {
      await login(String(data.get('email')).trim(), String(data.get('password')))
      window.location.hash = '/'
      onSignIn()
    } catch (error) {
      setNotice(message(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <header className="login-header">
        <a
          className="login-brand"
          href="#/login"
          aria-label="handoff, вход"
        >
          <Icon name="box" />
          <span>handoff</span>
        </a>
      </header>
      <main className="login-main">
        <div
          className="login-art"
          aria-hidden="true"
        >
          <img
            className="login-art-projector"
            src={projector}
            alt=""
            width="560"
            height="310"
          />
          <img
            className="login-art-cable"
            src={cable}
            alt=""
            width="560"
            height="310"
          />
          <img
            className="login-art-monitor"
            src={monitor}
            alt=""
            width="560"
            height="310"
          />
        </div>
        <div className="login-content">
          {forgot ? (
            <PasswordForm
              mode="request"
              onBack={() => setForgot(false)}
            />
          ) : (
            <>
              <div className="login-intro">
                <h1
                  ref={headingRef}
                  tabIndex={-1}
                >
                  Вход
                </h1>
                <p>Войдите с почтой и паролем лаборатории.</p>
              </div>
              <form
                className="login-form"
                aria-label="Вход"
                onSubmit={submit}
              >
                <label className="login-field">
                  Электронная почта
                  <input
                    type="email"
                    name="email"
                    autoComplete="username"
                    required
                  />
                </label>
                <label className="login-field">
                  Пароль
                  <input
                    type="password"
                    name="password"
                    autoComplete="current-password"
                    required
                  />
                </label>
                <button
                  disabled={busy}
                  type="submit"
                  className="login-submit"
                >
                  {busy ? 'Входим…' : 'Войти'}
                  <Icon name="arrow" />
                </button>
                <p
                  className="login-notice"
                  role="status"
                >
                  {notice}
                </p>
                <button
                  type="button"
                  className="underline"
                  onClick={() => setForgot(true)}
                >
                  Забыли пароль?
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
