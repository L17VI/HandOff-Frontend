import { useLabEvents } from '../../../features/events'
import { useState } from 'react'
import { formatPeriod } from '../../../features/equipment'
import type { InventoryItem } from '../../../features/equipment/model/inventory'
import { requestStatusLabels } from '../../../features/requests'
import {
  getPendingConflicts,
  staffEquipmentNames,
  staffEventName,
  type StaffRequest,
} from '../../../features/requests/model/staffRequest'
import { Icon, type IconName } from '../../../shared/ui/Icon'
import { AdminHeading } from '../ui/AdminHeading'
import { AdminSelect } from '../ui/AdminSelect'
import { AdminTable } from '../ui/AdminTable'
import { MetricContent } from '../ui/MetricContent'

export const staffRequestsHref = '#/staff/requests'

const views = [
  { id: 'pending', label: 'На рассмотрении' },
  { id: 'conflicts', label: 'Пересечения' },
  { id: 'extensions', label: 'Продления' },
  { id: 'all', label: 'Все заявки' },
] as const
type QueueView = (typeof views)[number]['id']

export function StaffRequestBadge({
  request,
  hasConflict = false,
}: {
  request: StaffRequest
  hasConflict?: boolean
}) {
  const hasExtension = request.status === 'issued' && Boolean(request.extension)
  const label = hasConflict
    ? 'Пересечение дат'
    : hasExtension
      ? 'Запрос продления'
      : request.status === 'dispute'
        ? 'Спор по возврату'
        : requestStatusLabels[request.status]
  return (
    <span
      className="admin-badge"
      data-status={hasConflict ? 'overlap' : hasExtension ? 'extension' : request.status}
    >
      {label}
    </span>
  )
}

export function StaffQueuePage({
  requests,
  inventory,
}: {
  requests: StaffRequest[]
  inventory: InventoryItem[]
}) {
  const labEvents = useLabEvents()
  const [view, setView] = useState<QueueView>('pending')
  const [query, setQuery] = useState('')
  const [eventId, setEventId] = useState('')
  const [day, setDay] = useState('')
  const pending = requests.filter((request) => request.status === 'pending')
  const extensions = requests.filter((request) => request.status === 'issued' && request.extension)
  const conflicts = pending.map((request) => ({
    id: request.id,
    with: getPendingConflicts(request, pending),
  }))
  const conflictIds = new Set(
    conflicts.filter((conflict) => conflict.with.length).map(({ id }) => id),
  )
  const pairs = conflicts.reduce(
    (count, conflict) => count + conflict.with.filter((entry) => entry.id > conflict.id).length,
    0,
  )
  const metrics: {
    view: QueueView
    title: string
    icon: IconName
    color: string
    count: number
  }[] = [
    {
      view: 'pending',
      title: 'Новые заявки',
      icon: 'clipboard',
      color: 'pending',
      count: pending.length,
    },
    { view: 'conflicts', title: 'Пересечения дат', icon: 'return', color: 'overdue', count: pairs },
    {
      view: 'extensions',
      title: 'Запросы на продление',
      icon: 'clock',
      color: 'issued',
      count: extensions.length,
    },
  ]
  const events = [
    ...new Map(requests.map((request) => [request.eventId, staffEventName(request, labEvents)])),
  ]
  const source =
    view === 'all'
      ? requests
      : view === 'extensions'
        ? extensions
        : view === 'conflicts'
          ? pending.filter(({ id }) => conflictIds.has(id))
          : [...pending, ...extensions]
  const search = query.trim().replace(/^№\s*/, '').toLocaleLowerCase('ru')
  const visible = source.filter(
    (request) =>
      (!eventId || request.eventId === eventId) &&
      (!day || (request.range.start <= day && day <= request.range.end)) &&
      [request.id, request.requester, staffEquipmentNames(request, inventory)].some((value) =>
        value.toLocaleLowerCase('ru').includes(search),
      ),
  )

  function resetFilters() {
    setQuery('')
    setEventId('')
    setDay('')
  }

  return (
    <>
      <AdminHeading
        title="Заявки"
        description="Рассматривайте заявки и выбирайте, кому выдать технику при пересечении дат."
      />
      <section
        className="admin-metrics staff-metrics"
        aria-label="Сводка по заявкам"
      >
        <div className="admin-metrics-grid">
          {metrics.map((metric) => (
            <button
              type="button"
              className={`admin-metric admin-metric-${metric.color}`}
              key={metric.view}
              onClick={() => {
                resetFilters()
                setView(metric.view)
              }}
            >
              <MetricContent
                title={metric.title}
                icon={metric.icon}
                count={metric.count}
              />
            </button>
          ))}
        </div>
      </section>
      <fieldset className="admin-catalog-groups staff-queue-views">
        <legend className="sr-only">Список заявок</legend>
        {views.map(({ id, label }) => (
          <label key={id}>
            <input
              type="radio"
              name="queue-view"
              checked={view === id}
              onChange={() => setView(id)}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <search
        className="staff-queue-filters"
        aria-label="Поиск и фильтры заявок"
      >
        <label className="admin-search">
          <span className="sr-only">Номер, имя или оборудование</span>
          <Icon name="search" />
          <input
            type="search"
            name="query"
            placeholder="Номер, имя или оборудование"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label>
          <span className="sr-only">Мероприятие</span>
          <AdminSelect
            name="event"
            value={eventId}
            onChange={(event) => setEventId(event.target.value)}
          >
            <option value="">Все мероприятия</option>
            {events
              .filter(([id]) => id)
              .map(([id, name]) => (
                <option
                  key={id}
                  value={id}
                >
                  {name}
                </option>
              ))}
          </AdminSelect>
        </label>
        <label className="staff-date-filter">
          <span>Дата брони</span>
          <input
            type="date"
            name="day"
            value={day}
            onChange={(event) => setDay(event.target.value)}
          />
        </label>
      </search>
      <p
        className="sr-only"
        role="status"
      >
        Найдено заявок: {visible.length}
      </p>
      {visible.length ? (
        <AdminTable
          label="Очередь заявок"
          headings={['Заявка', 'Студент', 'Мероприятие', 'Даты', 'Статус']}
        >
          {visible.map((request) => (
            <tr
              key={request.id}
              role="row"
              className={conflictIds.has(request.id) ? 'staff-conflict-row' : undefined}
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
                data-label="Мероприятие"
              >
                {staffEventName(request, labEvents)}
              </td>
              <td
                role="cell"
                data-label="Даты"
              >
                {formatPeriod(request.range)}
              </td>
              <td
                role="cell"
                data-label="Статус"
              >
                <StaffRequestBadge
                  request={request}
                  hasConflict={conflictIds.has(request.id)}
                />
              </td>
              <td role="cell">
                <a
                  className="admin-card-link admin-row-action"
                  href={`${staffRequestsHref}/${request.id}${view === 'extensions' ? '/extension' : ''}`}
                  aria-label={`Открыть заявку № ${request.id}`}
                >
                  Открыть
                </a>
              </td>
            </tr>
          ))}
        </AdminTable>
      ) : (
        <div className="admin-empty">
          <p>
            {query || eventId || day
              ? 'По этим фильтрам заявки не найдены.'
              : 'В этом списке пока нет заявок.'}
          </p>
          {(query || eventId || day) && (
            <button
              className="admin-row-action"
              type="button"
              onClick={resetFilters}
            >
              Сбросить фильтры
            </button>
          )}
        </div>
      )}
      {conflictIds.size > 0 && (
        <p className="admin-footnote">
          Даты пересекаются, если несколько студентов просят одну и ту же технику на общие дни.
        </p>
      )}
    </>
  )
}
