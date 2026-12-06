import { needsReturnReview } from '../../../features/requests/model/staffReturn'
import { useLabEvents } from '../../../features/events'
import { useState } from 'react'
import { formatPeriod } from '../../../features/equipment'
import type { InventoryItem } from '../../../features/equipment/model/inventory'
import { RequestHistory } from '../../../features/requests'
import {
  getDecisionError,
  getPendingConflicts,
  staffEquipmentNames,
  staffEventName,
  staffTaskLabels,
  type StaffDecision,
  type StaffRequest,
} from '../../../features/requests/model/staffRequest'
import { formatStorage, type StorageLocation } from '../../../features/storage/storage'
import { Icon } from '../../../shared/ui/Icon'
import { Modal } from '../../../shared/ui/Modal'
import { AdminBackLink } from '../ui/AdminBackLink'
import { AdminHeading } from '../ui/AdminHeading'
import { AdminTable } from '../ui/AdminTable'
import { StaffRequestBadge, staffRequestsHref } from './StaffQueuePage'

interface StaffRequestPageProps {
  request: StaffRequest
  requests: StaffRequest[]
  inventory: InventoryItem[]
  locations: StorageLocation[]
  onDecision: (id: string, decision: StaffDecision) => string | undefined
}

export function StaffRequestPage({
  request,
  requests,
  inventory,
  locations,
  onDecision,
}: StaffRequestPageProps) {
  const labEvents = useLabEvents()
  const conflicts = getPendingConflicts(request, requests)
  const sharedItems = request.equipmentIds.filter((id) =>
    conflicts.some((entry) => entry.equipmentIds.includes(id)),
  )

  return (
    <>
      <AdminBackLink
        href={staffRequestsHref}
        label="Все заявки"
      />
      <AdminHeading
        title={`Заявка № ${request.id}`}
        description={`${request.requester}, ${formatPeriod(request.range)} ${request.range.start.slice(0, 4)}`}
      >
        <div className="admin-form-actions">
          <StaffRequestBadge request={request} />
          {(needsReturnReview(request) || request.status === 'returned') && (
            <a
              className="admin-secondary"
              href={`#/staff/returns/${request.id}`}
            >
              {needsReturnReview(request) ? 'Проверить возврат' : 'Посмотреть возврат'}
            </a>
          )}
        </div>
      </AdminHeading>

      <div className="staff-request-grid">
        <section
          className="admin-panel staff-request-panel staff-request-details"
          aria-labelledby="student-needs"
        >
          <h2 id="student-needs">Что нужно студенту</h2>
          <dl className="staff-request-fields">
            <div>
              <dt>Мероприятие</dt>
              <dd>{staffEventName(request, labEvents)}</dd>
            </div>
            <div>
              <dt>Тип задачи</dt>
              <dd>{staffTaskLabels[request.task]}</dd>
            </div>
            <div>
              <dt>Место использования</dt>
              <dd>{request.location || 'Не указано'}</dd>
            </div>
            <div>
              <dt>Комментарий</dt>
              <dd>{request.comment || 'Без комментария'}</dd>
            </div>
          </dl>
          <AdminTable
            label="Оборудование в заявке"
            headings={['Оборудование', 'Количество', 'Место хранения']}
            hasActions={false}
          >
            {request.equipmentIds.map((id) => {
              const item = inventory.find((entry) => entry.id === id)
              const location = locations.find((entry) => entry.id === item?.storageId)
              return (
                <tr
                  key={id}
                  role="row"
                >
                  <th
                    scope="row"
                    role="rowheader"
                  >
                    <div className="admin-equipment">
                      {item?.image && (
                        <img
                          src={item.image}
                          alt=""
                        />
                      )}
                      <div>
                        <strong>{item?.name ?? 'Оборудование'}</strong>
                        <small>Инв. № {id}</small>
                      </div>
                    </div>
                  </th>
                  <td
                    role="cell"
                    data-label="Количество"
                  >
                    1 шт.
                  </td>
                  <td
                    role="cell"
                    data-label="Место хранения"
                  >
                    {location ? formatStorage(location) : 'Не указано'}
                  </td>
                </tr>
              )
            })}
          </AdminTable>
        </section>

        <section
          className="admin-panel staff-request-panel staff-request-decision"
          aria-labelledby="staff-decision"
        >
          <h2 id="staff-decision">{conflicts.length ? 'Пересечение дат' : 'Решение по заявке'}</h2>
          {conflicts.length > 0 && (
            <p className="admin-form-help">
              На общие даты запросили одну и ту же технику:{' '}
              {staffEquipmentNames({ ...request, equipmentIds: sharedItems }, inventory)}.
            </p>
          )}
          <RequestDecision {...{ request, requests, inventory, onDecision, conflicts }} />
        </section>
        <section
          className="admin-panel staff-request-panel staff-request-history"
          aria-labelledby="staff-history"
        >
          <h2 id="staff-history">История заявки</h2>
          <RequestHistory
            entries={request.history}
            perspective="staff"
          />
        </section>
      </div>
    </>
  )
}

function RequestDecision({
  request,
  requests,
  inventory,
  onDecision,
  conflicts,
}: Omit<StaffRequestPageProps, 'locations'> & { conflicts: StaffRequest[] }) {
  const [selectedId, select] = useState(request.id)
  const [error, setError] = useState('')
  const selected = conflicts.find(({ id }) => id === selectedId) ?? request
  const awaitingDecision = selected.status === 'pending'
  const canReject = awaitingDecision || selected.status === 'approved'
  const pendingExtension = request.status === 'issued' ? request.extension : undefined
  const approvalError = awaitingDecision
    ? getDecisionError(selected, requests, inventory, { type: 'approve' })
    : pendingExtension
      ? getDecisionError(request, requests, inventory, { type: 'approve_extension' })
      : undefined
  const affected = awaitingDecision ? getPendingConflicts(selected, requests) : []

  function act(id: string, decision: StaffDecision) {
    const message = onDecision(id, decision)
    setError(message ?? '')
    return !message
  }

  return (
    <>
      {conflicts.length > 0 && (
        <fieldset className="staff-candidates">
          <legend className="sr-only">Чью заявку одобрить</legend>
          {[request, ...conflicts].map((candidate) => {
            const overlap =
              candidate.id === request.id
                ? undefined
                : {
                    start:
                      candidate.range.start > request.range.start
                        ? candidate.range.start
                        : request.range.start,
                    end:
                      candidate.range.end < request.range.end
                        ? candidate.range.end
                        : request.range.end,
                  }
            return (
              <label
                className="staff-candidate"
                key={candidate.id}
              >
                <span className="staff-candidate-info">
                  <small>
                    № {candidate.id} / {staffTaskLabels[candidate.task]}
                  </small>
                  <strong>{candidate.requester}</strong>
                  <span>{formatPeriod(candidate.range)}</span>
                  {overlap && <small>Общие даты: {formatPeriod(overlap)}</small>}
                </span>
                <input
                  type="radio"
                  name="candidate"
                  checked={selected.id === candidate.id}
                  onChange={() => {
                    select(candidate.id)
                    setError('')
                  }}
                />
              </label>
            )
          })}
        </fieldset>
      )}
      {affected.length > 0 && (
        <p className="admin-form-help">
          При одобрении заявки № {selected.id} остальные пересекающиеся заявки будут отклонены с
          указанием причины.
        </p>
      )}
      {pendingExtension && (
        <div className="staff-extension">
          <strong>Запрос продления</strong>
          <p>
            Новая дата возврата:{' '}
            {formatPeriod({
              start: pendingExtension.requestedEnd,
              end: pendingExtension.requestedEnd,
            })}
          </p>
          {pendingExtension.reason && <p>{pendingExtension.reason}</p>}
        </div>
      )}
      {approvalError && <p className="staff-decision-warning">{approvalError}</p>}
      {error && (
        <p
          className="staff-decision-warning"
          role="alert"
        >
          {error}
        </p>
      )}
      {request.rejectionReason && (
        <div className="staff-extension">
          <strong>Причина отказа</strong>
          <p>{request.rejectionReason}</p>
        </div>
      )}
      <div className="staff-decision-actions">
        {awaitingDecision && (
          <button
            type="button"
            className="admin-primary"
            disabled={Boolean(approvalError)}
            onClick={() => act(selected.id, { type: 'approve' })}
          >
            <Icon name="check" />
            Одобрить заявку № {selected.id}
          </button>
        )}
        {pendingExtension && (
          <>
            <button
              type="button"
              className="admin-primary"
              disabled={Boolean(approvalError)}
              onClick={() => act(request.id, { type: 'approve_extension' })}
            >
              Одобрить продление
            </button>
            <button
              type="button"
              className="admin-secondary"
              onClick={() => act(request.id, { type: 'reject_extension' })}
            >
              Отклонить продление
            </button>
          </>
        )}
        {canReject && (
          <>
            <a
              className="admin-secondary"
              href={`${staffRequestsHref}/${selected.id}/reject`}
            >
              Отклонить с причиной
            </a>
            <Modal
              title={`Отменить заявку № ${selected.id}?`}
              trigger="Отменить заявку"
              triggerClassName="admin-primary admin-close-booking"
            >
              <p>Оборудование освободится для других заявок.</p>
              <div className="admin-form-actions">
                <button
                  type="button"
                  className="admin-primary admin-close-booking"
                  onClick={(event) => {
                    const dialog = event.currentTarget.closest('dialog')
                    if (act(selected.id, { type: 'cancel' })) {
                      dialog?.close()
                    }
                  }}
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
            </Modal>
          </>
        )}
      </div>
      {!canReject && !pendingExtension && !request.rejectionReason && (
        <p className="admin-form-help">Сейчас к этой заявке не требуется решение.</p>
      )}
    </>
  )
}
