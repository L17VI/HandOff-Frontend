import { useState, type FormEvent } from 'react'
import { RequestHistory, formatRequestPeriod } from '../../../features/requests'
import type { ReturnIssue } from '../../../features/requests/model/draft'
import {
  initialReturnItemState,
  needsReturnReview,
  returnIssues,
  returnItemStates,
  reviewReturn,
} from '../../../features/requests/model/staffReturn'
import type { StaffRequest } from '../../../features/requests/model/staffRequest'
import type { InventoryItem } from '../../../features/equipment/model/inventory'
import { formatStorage, type StorageLocation } from '../../../features/storage/storage'
import { Icon } from '../../../shared/ui/Icon'
import { AdminBackLink } from '../../admin/ui/AdminBackLink'
import { AdminHeading } from '../../admin/ui/AdminHeading'
import { AdminSelect } from '../../admin/ui/AdminSelect'
import { StaffDecisionResult } from '../../admin/ui/StaffDecisionResult'
import { AdminTable } from '../../admin/ui/AdminTable'
import { StaffRequestBadge } from '../../admin/requests/StaffQueuePage'

export const staffReturnsHref = '#/staff/returns'

export function ReturnReviewPage({
  request,
  inventory,
  locations,
  onSave,
}: {
  request: StaffRequest
  inventory: InventoryItem[]
  locations: StorageLocation[]
  onSave: (request: StaffRequest) => void
}) {
  const [items, setItems] = useState(() =>
    Object.fromEntries(request.equipmentIds.map((id) => [id, initialReturnItemState(request, id)])),
  )
  const [issue, setIssue] = useState<ReturnIssue>(
    request.returnInspection?.issue ??
      (request.returnReport?.returnedEquipmentIds.length === request.equipmentIds.length
        ? 'other'
        : 'incomplete'),
  )
  const [comment, setComment] = useState(request.returnInspection?.comment ?? '')
  const [error, setError] = useState('')
  const canReview = needsReturnReview(request)
  const report = request.returnReport
  const reportDate =
    report &&
    new Intl.DateTimeFormat('ru', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(report.submittedAt))

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const submitter = (event.nativeEvent as SubmitEvent).submitter
    const decision =
      submitter?.getAttribute('value') === 'dispute'
        ? { type: 'dispute' as const, issue, comment }
        : { type: 'confirm' as const }
    const result = reviewReturn(request, items, decision, new Date().toISOString())
    if ('error' in result) {
      setError(result.error)
      return
    }
    setError('')
    onSave(result.request)
  }

  return (
    <>
      <AdminBackLink
        href={staffReturnsHref}
        label="К выдаче и возврату"
      />
      <AdminHeading
        title={`Возврат по заявке № ${request.id}`}
        description={
          reportDate
            ? `${request.requester}, отметка о возврате от ${reportDate}`
            : `${request.requester}, ${formatRequestPeriod(request.range)}`
        }
      >
        <StaffRequestBadge request={request} />
      </AdminHeading>
      {request.status === 'dispute' && (
        <StaffDecisionResult
          kind="dispute"
          description={
            request.returnInspection?.comment ??
            request.note ??
            'Отметка студента и результат проверки сохранены в истории.'
          }
          href={staffReturnsHref}
          action="К выдаче и возврату"
        />
      )}
      <div className="staff-return-grid">
        <form
          className="admin-panel admin-page-form"
          onSubmit={submit}
        >
          <h2>{canReview ? 'Проверить комплект' : 'Комплект возвращён'}</h2>
          {report?.issue && (
            <div className="admin-info">
              <Icon name="info" />
              <div>
                <strong>Комментарий студента</strong>
                <p>{report.issue}</p>
              </div>
            </div>
          )}
          <AdminTable
            label="Комплект к проверке"
            headings={['Позиция', 'Где проверить', 'Состояние']}
            hasActions={false}
          >
            {request.equipmentIds.map((id) => {
              const item = inventory.find((entry) => entry.id === id)
              const place = locations.find((entry) => entry.id === item?.storageId)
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
                      <div>
                        <strong>{item?.name ?? `Инв. № ${id}`}</strong>
                        {item && <small>Инв. № {id}</small>}
                        {report && (
                          <small>
                            {report.returnedEquipmentIds.includes(id)
                              ? 'Студент отметил возврат'
                              : 'Студент не отметил возврат'}
                          </small>
                        )}
                      </div>
                    </div>
                  </th>
                  <td
                    role="cell"
                    data-label="Где проверить"
                  >
                    {place ? formatStorage(place) : 'Место не указано'}
                  </td>
                  <td
                    role="cell"
                    data-label="Состояние"
                  >
                    {canReview ? (
                      <AdminSelect
                        name={`item-${id}`}
                        aria-label={`Состояние: ${item?.name ?? id}`}
                        value={items[id]}
                        onChange={(event) => {
                          const value = event.target.value
                          if (
                            value === 'unchecked' ||
                            value === 'present' ||
                            value === 'missing' ||
                            value === 'damaged'
                          ) {
                            setItems((current) => ({ ...current, [id]: value }))
                            setError('')
                          }
                        }}
                      >
                        {Object.entries(returnItemStates).map(([key, label]) => (
                          <option
                            key={key}
                            value={key}
                          >
                            {label}
                          </option>
                        ))}
                      </AdminSelect>
                    ) : (
                      <span
                        className="admin-badge"
                        data-status="available"
                      >
                        На месте
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </AdminTable>
          {canReview && (
            <>
              <label>
                Тип расхождения
                <AdminSelect
                  name="issue"
                  value={issue}
                  onChange={(event) => {
                    const value = event.target.value
                    if (value === 'incomplete' || value === 'damage' || value === 'other') {
                      setIssue(value)
                      setError('')
                    }
                  }}
                >
                  {Object.entries(returnIssues).map(([key, label]) => (
                    <option
                      key={key}
                      value={key}
                    >
                      {label}
                    </option>
                  ))}
                </AdminSelect>
              </label>
              <label>
                Комментарий к спору
                <textarea
                  value={comment}
                  maxLength={1000}
                  placeholder="Что не вернули или повредили?"
                  onChange={(event) => {
                    setComment(event.target.value)
                    setError('')
                  }}
                />
              </label>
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
                  className="admin-primary"
                  type="submit"
                  value="confirm"
                >
                  {request.status === 'dispute'
                    ? 'Закрыть спор и принять комплект'
                    : 'Подтвердить возврат'}
                </button>
                <button
                  className="admin-primary admin-close-booking"
                  type="submit"
                  value="dispute"
                >
                  {request.status === 'dispute' ? 'Обновить спор' : 'Отметить спор'}
                </button>
              </div>
            </>
          )}
        </form>
        <aside className="admin-booking-aside">
          <section className="admin-panel staff-request-panel">
            <h2>Что произошло</h2>
            <RequestHistory
              entries={request.history}
              perspective="staff"
            />
          </section>
          {canReview && (
            <div className="admin-info">
              <Icon name="info" />
              <div>
                <strong>Отметка студента сохранится</strong>
                <p>Результат проверки появится в истории заявки.</p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </>
  )
}
