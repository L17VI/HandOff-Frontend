import { useState, type FormEvent } from 'react'
import type { InventoryItem } from '../../../features/equipment/model/inventory'
import {
  staffEquipmentNames,
  type StaffRequest,
} from '../../../features/requests/model/staffRequest'
import { AdminBackLink } from '../ui/AdminBackLink'
import { AdminHeading } from '../ui/AdminHeading'
import { clearFieldError, readFormFields, reportFieldError } from '../ui/adminForm'
import { staffRequestsHref } from './StaffQueuePage'

export function RejectRequestPage({
  request,
  inventory,
  onReject,
}: {
  request: StaffRequest
  inventory: InventoryItem[]
  onReject: (reason: string) => string | undefined
}) {
  const [error, setError] = useState('')
  const back = `${staffRequestsHref}/${request.id}`
  const canReject = request.status === 'pending' || request.status === 'approved'

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const reason = readFormFields(form)('reason')
    if (!reason) {
      reportFieldError(form, 'reason', 'Напишите причину отказа.')
      return
    }
    setError(onReject(reason) ?? '')
  }

  return (
    <>
      <AdminBackLink
        href={back}
        label={`К заявке № ${request.id}`}
      />
      <AdminHeading
        title={`Отклонить заявку № ${request.id}`}
        description={
          canReject
            ? `${request.requester} увидит причину в уведомлении и в своей заявке.`
            : 'Эту заявку уже нельзя отклонить.'
        }
      />
      {canReject && (
        <div className="admin-narrow-page">
          <form
            className="admin-panel admin-page-form"
            method="post"
            aria-labelledby="rejection-heading"
            onSubmit={submit}
            onInput={(event) => {
              clearFieldError(event.target)
              setError('')
            }}
          >
            <h2 id="rejection-heading">Причина отказа</h2>
            <label>
              Сообщение для студента
              <textarea
                name="reason"
                rows={4}
                maxLength={500}
                required
                placeholder="Объясните, почему технику не получится выдать на эти даты."
              />
            </label>
            <dl className="staff-request-fields">
              <div>
                <dt>Оборудование</dt>
                <dd>{staffEquipmentNames(request, inventory)}</dd>
              </div>
            </dl>
            {error && (
              <p
                className="staff-decision-warning"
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
                Отклонить заявку
              </button>
              <a
                className="admin-secondary"
                href={back}
              >
                Назад
              </a>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
