import { useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { formatPeriod } from '../../../features/equipment'
import type { StaffRequest } from '../../../features/requests/model/staffRequest'
import { Modal } from '../../../shared/ui/Modal'

export function ApproveConflictDialog({
  request,
  affected,
  onConfirm,
}: {
  request: StaffRequest
  affected: StaffRequest[]
  onConfirm: () => string | undefined
}) {
  const [error, setError] = useState('')

  function confirm(event: MouseEvent<HTMLButtonElement>) {
    const message = onConfirm()
    if (message) {
      setError(message)
      return
    }
    event.currentTarget.closest('dialog')?.close()
  }

  return (
    <Modal
      title={`Выбрать заявку № ${request.id}?`}
      trigger={`Одобрить заявку № ${request.id}`}
      triggerClassName="admin-primary"
      onClose={() => setError('')}
    >
      <div className="staff-decision-dialog">
        <p>
          <strong>{request.requester}</strong>
          <br />
          {formatPeriod(request.range)}
        </p>
        <div className="staff-decision-warning">
          <p>
            Эти заявки на то же оборудование пересекаются по датам. Они будут отклонены с указанием
            причины.
          </p>
          <ul>
            {affected.map((entry) => (
              <li key={entry.id}>
                № {entry.id}, {entry.requester} ({formatPeriod(entry.range)})
              </li>
            ))}
          </ul>
        </div>
        {error && (
          <p
            className="staff-form-error"
            role="alert"
          >
            {error}
          </p>
        )}
        <div className="admin-form-actions">
          <button
            type="button"
            className="admin-primary"
            onClick={confirm}
          >
            Одобрить № {request.id}
          </button>
          <button
            type="button"
            className="admin-secondary"
            onClick={(event) => event.currentTarget.closest('dialog')?.close()}
          >
            К сравнению
          </button>
        </div>
      </div>
    </Modal>
  )
}

export function CancelStaffRequestDialog({
  requestId,
  onConfirm,
}: {
  requestId: string
  onConfirm: (reason: string) => string | undefined
}) {
  const [error, setError] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  const reasonRef = useRef<HTMLInputElement>(null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const reason = reasonRef.current?.value.trim() ?? ''
    if (!reason) {
      setError('Укажите причину отмены.')
      reasonRef.current?.focus()
      return
    }
    const message = onConfirm(reason)
    if (message) {
      setError(message)
      return
    }
    event.currentTarget.closest('dialog')?.close()
  }

  return (
    <Modal
      title={`Отменить заявку № ${requestId}?`}
      trigger="Отменить заявку"
      triggerClassName="admin-primary admin-close-booking"
      onClose={() => {
        setError('')
        formRef.current?.reset()
      }}
    >
      <form
        className="admin-page-form staff-decision-dialog"
        onSubmit={submit}
        ref={formRef}
      >
        <p>Отменить заявку можно до выдачи. Студент получит уведомление с причиной.</p>
        <label>
          Причина отмены
          <input
            name="reason"
            ref={reasonRef}
            required
            maxLength={500}
            placeholder="Например, оборудование нужно проверить"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'staff-cancel-error' : undefined}
            onChange={() => setError('')}
          />
        </label>
        {error && (
          <p
            className="staff-form-error"
            id="staff-cancel-error"
            role="alert"
          >
            {error}
          </p>
        )}
        <div className="admin-form-actions">
          <button
            type="submit"
            className="admin-primary admin-close-booking"
          >
            Подтвердить отмену
          </button>
          <button
            type="button"
            className="admin-secondary"
            onClick={(event) => event.currentTarget.closest('dialog')?.close()}
          >
            Назад
          </button>
        </div>
      </form>
    </Modal>
  )
}
