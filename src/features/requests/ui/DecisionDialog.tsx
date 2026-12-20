import { IssueFields } from './IssueFields'
import { Assignments } from './Assignments'
import { useState, type FormEvent } from 'react'
import { Modal } from '../../../shared/ui/Modal'
import { message } from '../../../shared/api/client'
import { decide, type Decision, type StaffRequest } from '../api/staff'

const labels: Record<Decision, string> = {
  cancel: 'Отменить заявку',
  approve: 'Одобрить',
  reject: 'Отклонить',
  pickup: 'Выдать комплект',
  verify: 'Подтвердить возврат',
  report: 'Сообщить о проблеме',
  extend: 'Одобрить продление',
  denyExtension: 'Отклонить продление',
  resolve: 'Закрыть проблему',
  reopen: 'Открыть проблему снова',
}
interface Props {
  admin: boolean
  request: StaffRequest
  action: Decision
  onUpdate: (request: StaffRequest) => void
  issueId?: string
}
export function DecisionDialog({ admin, request, action, onUpdate, issueId }: Props) {
  const [revision, setRevision] = useState(0)
  const [manual, setManual] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const label = labels[action]
  const negative = ['reject', 'denyExtension', 'report'].includes(action)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) {
      return
    }
    const form = event.currentTarget
    setBusy(true)
    setError('')
    try {
      const result = await decide(request, action, new FormData(form), issueId)
      form.closest('dialog')?.close()
      onUpdate(result)
    } catch (reason) {
      setError(message(reason))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      title={label}
      trigger={label}
      triggerClassName={negative || action === 'cancel' ? 'request-secondary' : 'request-primary'}
      onClose={() => {
        setError('')
        setManual(false)
        setRevision((value) => value + 1)
      }}
    >
      <form
        key={revision}
        className="staff-form"
        onSubmit={submit}
      >
        <p>
          Заявка № {request.id}, {request.applicant}
        </p>
        {action === 'reopen' && (
          <label>
            Комментарий
            <textarea
              name="note"
              defaultValue={request.incidents.find((issue) => issue.id === issueId)?.notes}
            />
          </label>
        )}
        {action === 'cancel' && <p>Бронь будет снята. Отменить это действие нельзя.</p>}
        {action === 'approve' && (
          <>
            <p>При одобрении пересекающиеся заявки могут быть отклонены.</p>
            <label className="admin-choice">
              <input
                type="checkbox"
                name="manual"
                checked={manual}
                onChange={(event) => setManual(event.target.checked)}
              />
              Выбрать экземпляры вручную
            </label>
            {manual ? (
              <Assignments
                request={request}
                admin={admin}
              />
            ) : (
              <p>Сервер автоматически подберёт свободные экземпляры.</p>
            )}
          </>
        )}
        {action === 'pickup' && (
          <p>Подтвердите, что передали весь комплект и сверили номера на бирках.</p>
        )}
        {action === 'verify' && (
          <fieldset className="grid gap-3">
            <legend>Проверьте каждый экземпляр</legend>
            {request.units.map((unit) => (
              <label
                key={unit.id}
                className="admin-choice"
              >
                <input
                  required
                  type="checkbox"
                  name="checkedUnit"
                  value={unit.id}
                />
                {request.items.find((item) => item.id === unit.modelId)?.name}, инв. № {unit.number}{' '}
                на месте и исправен
              </label>
            ))}
          </fieldset>
        )}
        {action === 'report' && (
          <IssueFields
            units={request.units}
            required
          />
        )}
        {((negative && action !== 'report') || action === 'resolve') && (
          <label>
            {action === 'resolve' ? 'Как решили проблему?' : 'Причина отказа'}
            <textarea
              name="note"
              required
              maxLength={2000}
              rows={3}
            />
          </label>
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
          className="request-primary"
          disabled={busy}
        >
          {busy ? 'Сохраняем…' : label}
        </button>
      </form>
    </Modal>
  )
}
