import { useState } from 'react'
import type { InventoryItem } from '../../../features/equipment/model/inventory'
import { formatPeriod } from '../../../features/equipment'
import type { StaffRequest } from '../../../features/requests/model/staffRequest'
import { needsReturnReview } from '../../../features/requests/model/staffReturn'
import { Icon } from '../../../shared/ui/Icon'
import { AdminHeading } from '../../admin/ui/AdminHeading'
import { AdminSelect } from '../../admin/ui/AdminSelect'
import { AdminTable } from '../../admin/ui/AdminTable'
import { staffRequestsHref } from '../../admin/requests/StaffQueuePage'
import { staffReturnsHref } from './ReturnReviewPage'

const views = [
  { id: 'active', label: 'На руках' },
  { id: 'pickup', label: 'К выдаче' },
  { id: 'review', label: 'Возвраты' },
  { id: 'history', label: 'История' },
] as const

const statuses: Partial<Record<StaffRequest['status'] | 'overdue', string>> = {
  approved: 'К выдаче',
  issued: 'Выдано',
  overdue: 'Просрочено',
  return_pending: 'Возврат отмечен',
  dispute: 'Спор по возврату',
  returned: 'Возвращено',
} as const

function matchesView(request: StaffRequest, view: (typeof views)[number]['id']) {
  switch (view) {
    case 'active':
      return request.status === 'issued' || needsReturnReview(request)
    case 'pickup':
      return request.status === 'approved'
    case 'review':
      return needsReturnReview(request)
    case 'history':
      return request.status === 'returned'
  }
}

export function StaffReturnsPage({
  requests,
  inventory,
}: {
  requests: StaffRequest[]
  inventory: InventoryItem[]
}) {
  const [view, setView] = useState<(typeof views)[number]['id']>('active')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [today] = useState(() => new Intl.DateTimeFormat('sv-SE').format(new Date()))
  const rows = requests.flatMap((request) => {
    if (!matchesView(request, view)) {
      return []
    }
    const overdue = request.status === 'issued' && (request.overdue || request.range.end < today)
    const status = overdue ? 'overdue' : request.status
    const statusLabel = statuses[status]
    if (!statusLabel) {
      return []
    }
    return request.equipmentIds.map((id) => ({
      request,
      id,
      status,
      statusLabel,
      item: inventory.find((entry) => entry.id === id),
    }))
  })
  const search = query.trim().toLocaleLowerCase('ru').replace(/^№\s*/, '')
  const visible = rows.filter(
    ({ request, id, status, item }) =>
      (!filter || status === filter) &&
      `${item?.name ?? ''} ${id} ${request.id} ${request.requester}`
        .toLocaleLowerCase('ru')
        .includes(search),
  )
  const flagged = requests.filter(
    (request) =>
      request.status === 'return_pending' &&
      request.returnReport &&
      (request.returnReport.issue ||
        request.returnReport.returnedEquipmentIds.length < request.equipmentIds.length),
  )
  const firstFlagged = flagged[0]
  return (
    <>
      <AdminHeading
        title="Выдача и возврат"
        description="Узнайте, у кого техника и какие комплекты пора проверить."
      />
      <fieldset className="admin-catalog-groups">
        <legend className="sr-only">Список выдачи и возврата</legend>
        {views.map(({ id, label }) => (
          <label key={id}>
            <input
              type="radio"
              name="handover-view"
              checked={view === id}
              onChange={() => {
                setView(id)
                setFilter('')
              }}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      {firstFlagged && (view === 'active' || view === 'review') && (
        <div className="admin-info staff-return-alert">
          <Icon name="info" />
          <div>
            <strong>Есть замечания к возврату</strong>
            <p>
              {flagged.length === 1
                ? `Проверьте отметку студента по заявке № ${firstFlagged.id}.`
                : `Возвратов с замечаниями: ${flagged.length}.`}
            </p>
          </div>
          <a
            className="admin-secondary"
            href={`${staffReturnsHref}/${firstFlagged.id}`}
          >
            Проверить возврат
          </a>
        </div>
      )}
      <search
        className="admin-user-filters"
        aria-label="Поиск по выдаче и возврату"
      >
        <label className="admin-search">
          <span className="sr-only">Оборудование, номер или студент</span>
          <Icon name="search" />
          <input
            type="search"
            placeholder="Оборудование, номер или студент"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <AdminSelect
          name="status"
          aria-label="Статус"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="">Все статусы</option>
          {Object.entries(statuses)
            .filter(([id]) => rows.some((row) => row.status === id))
            .map(([id, label]) => (
              <option
                key={id}
                value={id}
              >
                {label}
              </option>
            ))}
        </AdminSelect>
      </search>
      {visible.length ? (
        <AdminTable
          label="Выдача и возврат оборудования"
          headings={['Оборудование', 'У кого', 'Заявка', 'Вернуть до', 'Статус']}
        >
          {visible.map(({ item, id, request, status, statusLabel }) => {
            const extension = request.status === 'issued' && request.extension
            const review = needsReturnReview(request) || request.status === 'returned'
            const issue = request.returnInspection?.items[id]
            const notReported =
              request.status === 'return_pending' &&
              request.returnReport &&
              !request.returnReport.returnedEquipmentIds.includes(id)
            const label =
              issue === 'missing' && request.status === 'dispute'
                ? 'Не найдено'
                : issue === 'damaged' && request.status === 'dispute'
                  ? 'Повреждено'
                  : notReported
                    ? 'Не отмечено'
                    : statusLabel
            return (
              <tr
                key={`${request.id}-${id}`}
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
                  data-label="У кого"
                >
                  {request.requester}
                </td>
                <td
                  role="cell"
                  data-label="Заявка"
                >
                  № {request.id}
                </td>
                <td
                  role="cell"
                  data-label="Вернуть до"
                >
                  {formatPeriod({ start: request.range.end, end: request.range.end })}
                </td>
                <td
                  role="cell"
                  data-label="Статус"
                >
                  <span
                    className="admin-badge"
                    data-status={notReported ? 'overlap' : status}
                  >
                    {label}
                  </span>
                </td>
                <td role="cell">
                  <a
                    className="admin-card-link admin-row-action"
                    href={`${review ? staffReturnsHref : staffRequestsHref}/${request.id}${extension ? '/extension' : ''}`}
                    aria-label={`${review ? 'Открыть возврат' : extension ? 'Рассмотреть продление' : 'Открыть заявку'} № ${request.id}, инв. № ${id}`}
                  >
                    {needsReturnReview(request)
                      ? 'Проверить'
                      : request.extension && request.status === 'issued'
                        ? 'Продление'
                        : 'Открыть'}
                  </a>
                </td>
              </tr>
            )
          })}
        </AdminTable>
      ) : (
        <p
          className="admin-empty"
          role="status"
        >
          {search || filter
            ? 'По этим фильтрам ничего не найдено.'
            : 'В этом списке пока нет оборудования.'}
        </p>
      )}
    </>
  )
}
