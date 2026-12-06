import { useRef, useState, type FormEvent } from 'react'
import { formatRequestPeriod } from '../../../features/requests'
import {
  getDecisionError,
  staffEquipmentNames,
  type StaffDecision,
  type StaffRequest,
} from '../../../features/requests/model/staffRequest'
import type { InventoryItem } from '../../../features/equipment/model/inventory'
import { Icon } from '../../../shared/ui/Icon'
import { AdminBackLink } from '../../admin/ui/AdminBackLink'
import { AdminHeading } from '../../admin/ui/AdminHeading'

function formatDueDate(day: string) {
  return formatRequestPeriod({ start: day, end: day })
}

export function StaffExtensionPage({
  request,
  requests,
  inventory,
  onDecision,
}: {
  request: StaffRequest
  requests: StaffRequest[]
  inventory: InventoryItem[]
  onDecision: (id: string, decision: StaffDecision) => string | undefined
}) {
  const [error, setError] = useState('')
  const [invalidReason, setInvalidReason] = useState(false)
  const reasonInput = useRef<HTMLTextAreaElement>(null)
  const extension = request.status === 'issued' ? request.extension : undefined
  const approvalError = getDecisionError(request, requests, inventory, {
    type: 'approve_extension',
  })
  const requestHref = `#/staff/requests/${request.id}`

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const reason = reasonInput.current?.value.trim() ?? ''
    if (!reason) {
      setInvalidReason(true)
      setError('Укажите причину отказа. Студент увидит её в уведомлении.')
      reasonInput.current?.focus()
      return
    }
    setError(onDecision(request.id, { type: 'reject_extension', reason }) ?? '')
  }

  return (
    <>
      <AdminBackLink
        href={requestHref}
        label={`К заявке № ${request.id}`}
      />
      <AdminHeading
        title={`Продление заявки № ${request.id}`}
        description={`${request.requester} / ${staffEquipmentNames(request, inventory)}`}
      />
      <div className="admin-narrow-page">
        {extension ? (
          <form
            className="admin-panel admin-page-form"
            onSubmit={submit}
            aria-labelledby="extension-due"
          >
            <h2 id="extension-due">Новый срок возврата</h2>
            <dl className="staff-request-fields">
              <div>
                <dt>Текущий срок</dt>
                <dd>
                  <time dateTime={request.range.end}>{formatDueDate(request.range.end)}</time>
                </dd>
              </div>
              <div>
                <dt>Запрошенный срок</dt>
                <dd>
                  <time dateTime={extension.requestedEnd}>
                    {formatDueDate(extension.requestedEnd)}
                  </time>
                </dd>
              </div>
            </dl>
            {extension.reason && (
              <div className="staff-extension">
                <strong>Комментарий студента</strong>
                <p>{extension.reason}</p>
              </div>
            )}
            <div
              className={`admin-info ${approvalError ? 'admin-info-warning' : 'staff-extension-available'}`}
            >
              <Icon name={approvalError ? 'info' : 'check'} />
              <div>
                <strong>
                  {approvalError
                    ? 'Продлить бронь сейчас нельзя'
                    : 'Комплект свободен на дополнительные даты'}
                </strong>
                <p>{approvalError ?? 'После одобрения новый срок появится в заявке студента.'}</p>
              </div>
            </div>
            <label>
              Причина отказа
              <textarea
                name="reason"
                ref={reasonInput}
                maxLength={500}
                aria-invalid={invalidReason || undefined}
                aria-describedby={invalidReason ? 'extension-error' : 'extension-reason-help'}
                onChange={() => {
                  setError('')
                  setInvalidReason(false)
                }}
              />
              <span
                className="admin-form-help"
                id="extension-reason-help"
              >
                Заполните, если отклоняете запрос.
              </span>
            </label>
            {error && (
              <p
                className="staff-form-error"
                id="extension-error"
                role="alert"
              >
                {error}
              </p>
            )}
            <div className="admin-form-actions staff-extension-actions">
              <button
                type="button"
                className="admin-primary"
                disabled={Boolean(approvalError)}
                onClick={() =>
                  setError(onDecision(request.id, { type: 'approve_extension' }) ?? '')
                }
              >
                <Icon name="check" /> Одобрить продление
              </button>
              <button
                type="submit"
                className="admin-secondary"
              >
                Отклонить продление
              </button>
            </div>
          </form>
        ) : (
          <p className="admin-empty">У этой заявки сейчас нет запроса на продление.</p>
        )}
      </div>
    </>
  )
}
