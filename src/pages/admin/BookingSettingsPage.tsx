import type { FormEvent } from 'react'
import { Icon } from '../../shared/ui/Icon'
import { AdminHeading } from './ui/AdminHeading'
import { clearFieldError, readFormFields, reportFieldError } from './ui/adminForm'

export function BookingSettingsPage({
  maxBookingDays,
  onSave,
}: {
  maxBookingDays: number
  onSave: (days: number) => void
}) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const days = Number(readFormFields(form)('maxBookingDays'))

    if (!Number.isSafeInteger(days) || days < 1) {
      reportFieldError(form, 'maxBookingDays', 'Укажите целое число от 1.')
      return
    }

    onSave(days)
  }

  return (
    <>
      <AdminHeading
        title="Настройки бронирования"
        description="Общие правила для каталога лаборатории."
      />
      <div className="admin-narrow-page">
        <form
          className="admin-panel admin-page-form"
          method="post"
          aria-labelledby="booking-duration"
          onSubmit={save}
          onInput={(event) => clearFieldError(event.target)}
        >
          <h2 id="booking-duration">Срок брони</h2>
          <label>
            Максимум дней на одну бронь
            <input
              className="admin-days-input"
              name="maxBookingDays"
              type="number"
              min="1"
              step="1"
              required
              defaultValue={maxBookingDays}
              aria-describedby="booking-duration-help"
            />
          </label>
          <p
            className="admin-form-help"
            id="booking-duration-help"
          >
            Срок считается в календарных днях. Если нужно больше времени, студент может запросить
            продление.
          </p>
          <div className="admin-form-actions">
            <button
              type="submit"
              className="admin-primary"
            >
              <Icon name="check" />
              Сохранить настройки
            </button>
          </div>
        </form>
        <aside className="admin-info">
          <Icon name="info" />
          <div>
            <strong>Материальный пропуск</strong>
            <p>
              Если оборудование вуза нужно вынести из корпуса, подайте заявку минимум за 5 дней.
            </p>
          </div>
        </aside>
      </div>
    </>
  )
}
