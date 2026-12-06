import { useRef, useState, type FormEvent } from 'react'
import { eventKindLabels, type LabEvent } from '../../../features/events'
import type { InventoryItem } from '../../../features/equipment/model/inventory'
import { formatRequestPeriod } from '../../../features/requests'
import {
  staffEquipmentNames,
  type StaffRequest,
} from '../../../features/requests/model/staffRequest'
import { Icon } from '../../../shared/ui/Icon'
import { AdminBackLink } from '../../admin/ui/AdminBackLink'
import { AdminHeading } from '../../admin/ui/AdminHeading'
import { AdminSelect } from '../../admin/ui/AdminSelect'
import { AdminTable } from '../../admin/ui/AdminTable'
import { StaffRequestBadge, staffRequestsHref } from '../../admin/requests/StaffQueuePage'
import { staffEventsHref } from './StaffEventsPage'

export function StaffEventPage({
  event,
  requests,
  inventory,
}: {
  event: LabEvent
  requests: StaffRequest[]
  inventory: InventoryItem[]
}) {
  const related = requests.filter((request) => request.eventId === event.id)
  return (
    <>
      <AdminBackLink
        href={staffEventsHref}
        label="К мероприятиям"
      />
      <AdminHeading
        title={event.name}
        description={`${formatRequestPeriod(event.range)}, ${event.venue}`}
      >
        <span className="admin-badge">{eventKindLabels[event.kind]}</span>
      </AdminHeading>
      <section className="admin-panel staff-request-panel">
        <h2>Заявки на оборудование</h2>
        {related.length ? (
          <AdminTable
            label="Заявки на мероприятие"
            headings={['Заявка', 'Студент', 'Даты', 'Статус']}
          >
            {related.map((request) => (
              <tr
                key={request.id}
                role="row"
              >
                <th
                  scope="row"
                  role="rowheader"
                >
                  <div className="admin-equipment">
                    <div>
                      <strong>№ {request.id}</strong>
                      <small>{staffEquipmentNames(request, inventory)}</small>
                    </div>
                  </div>
                </th>
                <td
                  role="cell"
                  data-label="Студент"
                >
                  {request.requester}
                </td>
                <td
                  role="cell"
                  data-label="Даты"
                >
                  {formatRequestPeriod(request.range)}
                </td>
                <td
                  role="cell"
                  data-label="Статус"
                >
                  <StaffRequestBadge request={request} />
                </td>
                <td role="cell">
                  <a
                    className="admin-card-link admin-row-action"
                    href={`${staffRequestsHref}/${request.id}`}
                    aria-label={`Открыть заявку № ${request.id}`}
                  >
                    Открыть
                  </a>
                </td>
              </tr>
            ))}
          </AdminTable>
        ) : (
          <p className="admin-form-help">Заявок на это мероприятие пока нет.</p>
        )}
      </section>
    </>
  )
}

export function NewStaffEventPage({ onSave }: { onSave: (event: LabEvent) => void }) {
  const [start, setStart] = useState('')
  const [error, setError] = useState('')
  const nameInput = useRef<HTMLInputElement>(null)
  const venueInput = useRef<HTMLInputElement>(null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    const venue = String(data.get('venue') ?? '').trim()
    const end = String(data.get('end') ?? '')
    const kind = data.get('kind')
    if (!name || !venue) {
      setError(!name ? 'Введите название мероприятия.' : 'Укажите площадку.')
      const input = !name ? nameInput : venueInput
      input.current?.focus()
      return
    }
    if (!start || !end || end < start || (kind !== 'internal' && kind !== 'external')) {
      setError('Проверьте даты и тип мероприятия.')
      return
    }
    onSave({
      id: crypto.randomUUID(),
      name,
      shortName: name,
      venue,
      range: { start, end },
      kind,
      bookings: [],
    })
  }

  return (
    <>
      <AdminBackLink
        href={staffEventsHref}
        label="К мероприятиям"
      />
      <AdminHeading
        title="Новое мероприятие"
        description="После сохранения мероприятие появится в календаре и в форме заявки."
      />
      <div className="admin-narrow-page">
        <form
          className="admin-panel admin-page-form"
          onSubmit={submit}
          onChange={() => setError('')}
          aria-labelledby="event-main-fields"
        >
          <h2 id="event-main-fields">Основное</h2>
          <label>
            Название{' '}
            <input
              name="name"
              ref={nameInput}
              required
              maxLength={120}
              placeholder="Например, выставка «Монтаж»"
            />
          </label>
          <div className="staff-event-dates">
            <label>
              Начало{' '}
              <input
                type="date"
                name="start"
                value={start}
                onChange={(event) => setStart(event.target.value)}
                required
              />
            </label>
            <label>
              Окончание{' '}
              <input
                type="date"
                name="end"
                min={start || undefined}
                required
              />
            </label>
          </div>
          <label>
            Тип мероприятия
            <AdminSelect name="kind">
              <option value="internal">Внутреннее мероприятие</option>
              <option value="external">Внешнее мероприятие</option>
            </AdminSelect>
          </label>
          <label>
            Площадка
            <span className="staff-event-venue">
              <Icon name="pin" />
              <input
                name="venue"
                ref={venueInput}
                required
                maxLength={120}
                placeholder="Например, Артэтаж"
              />
            </span>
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
              type="submit"
              className="admin-primary"
            >
              <Icon name="plus" /> Создать мероприятие
            </button>
            <a
              className="admin-secondary"
              href={staffEventsHref}
            >
              Отмена
            </a>
          </div>
        </form>
      </div>
    </>
  )
}
