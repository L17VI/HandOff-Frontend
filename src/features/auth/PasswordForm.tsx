import { useState, type FormEvent } from 'react'
import { api, clearSession, message, resetPassword } from '../../shared/api/client'
import { str } from '../../shared/api/decode'
type Props =
  | { mode: 'change' }
  | { mode: 'request'; onBack: () => void }
  | { mode: 'confirm'; token: string; onBack: () => void }
export function PasswordForm(props: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const requesting = props.mode === 'request'
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) {
      return
    }
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      if (props.mode === 'request') {
        await resetPassword({ email: str(form.get('email')).trim() })
      } else {
        const newPassword = str(form.get('newPassword'))
        if (newPassword !== form.get('repeatPassword')) {
          throw new Error('Пароли не совпадают.')
        }
        if (props.mode === 'change') {
          await api('/users/me/change-password', 'POST', {
            currentPassword: str(form.get('currentPassword')),
            newPassword,
          })
        } else {
          if (!props.token) {
            throw new Error('В ссылке нет кода восстановления. Запросите новое письмо.')
          }
          await resetPassword({ token: props.token, newPassword })
        }
        if (props.mode === 'change') {
          clearSession()
        } else {
          clearSession(false)
        }
      }
      setDone(true)
    } catch (reason) {
      setError(message(reason))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="grid gap-5">
      {props.mode !== 'change' && (
        <h1 className="text-3xl font-bold">
          {requesting ? 'Восстановление пароля' : 'Новый пароль'}
        </h1>
      )}
      {done ? (
        <p role="status">
          {requesting
            ? 'Если у вас есть активный аккаунт, на почту придёт ссылка для смены пароля.'
            : 'Пароль изменён. Войдите с новым паролем.'}
        </p>
      ) : (
        <form
          className="login-form"
          onSubmit={submit}
        >
          {requesting ? (
            <label className="login-field">
              Электронная почта
              <input
                type="email"
                autoComplete="email"
                name="email"
                required
              />
            </label>
          ) : (
            <>
              {props.mode === 'change' && (
                <label className="login-field">
                  Текущий пароль
                  <input
                    name="currentPassword"
                    type="password"
                    autoComplete="current-password"
                    maxLength={128}
                    required
                  />
                </label>
              )}
              <label className="login-field">
                Новый пароль, от 8 до 128 символов
                <input
                  name="newPassword"
                  autoComplete="new-password"
                  type="password"
                  minLength={8}
                  maxLength={128}
                  required
                />
              </label>
              <label className="login-field">
                Повторите пароль
                <input
                  name="repeatPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                />
              </label>
              <p>После смены пароля нужно будет войти заново.</p>
            </>
          )}
          {error && (
            <p
              role="alert"
              className="field-error"
            >
              {error}
            </p>
          )}
          <button
            type="submit"
            className="login-submit"
            disabled={busy}
          >
            {busy ? 'Отправляем…' : requesting ? 'Получить ссылку' : 'Сохранить пароль'}
          </button>
        </form>
      )}
      {props.mode !== 'change' && (
        <button
          type="button"
          className="underline"
          disabled={busy}
          onClick={props.onBack}
        >
          {done && !requesting ? 'Войти' : 'Назад'}
        </button>
      )}
    </div>
  )
}
