import { formatRequestPeriod, type StaffRequest } from '../../../features/requests'
import { getPendingConflicts } from '../../../features/lab-overview/overview'
import type { IconName } from '../../../shared/ui/Icon'
import { AdminTable } from '../ui/AdminTable'
import { MetricContent } from '../ui/MetricContent'
import { staffStatus } from '../../staff/requests/status'
export function QueueSummary({
  requests,
  onSelect,
}: {
  requests: StaffRequest[]
  onSelect: (view: string) => void
}) {
  const pending = requests.filter((request) => request.status === 'pending')
  const extensions = requests.filter((request) => request.extension)
  const conflicts = pending.map((request) => ({
    id: request.id,
    with: getPendingConflicts(request, pending),
  }))
  const pairs = conflicts.reduce(
    (count, conflict) => count + conflict.with.filter((entry) => entry.id > conflict.id).length,
    0,
  )
  const metrics: {
    view: string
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
      view: 'extension',
      title: 'Запросы на продление',
      icon: 'clock',
      color: 'issued',
      count: extensions.length,
    },
  ]
  return (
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
              onSelect(metric.view)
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
  )
}
export function StaffQueuePage({
  visible,
  conflictIds,
}: {
  visible: StaffRequest[]
  conflictIds: Set<string>
}) {
  return (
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
                <small>{request.items.map((item) => item.name).join(', ')}</small>
              </div>
            </div>
          </th>
          <td
            role="cell"
            data-label="Студент"
          >
            {request.applicant}
          </td>
          <td
            role="cell"
            data-label="Мероприятие"
          >
            {request.eventName}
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
            <span
              className="admin-badge"
              data-status={conflictIds.has(request.id) ? 'overlap' : request.status}
            >
              {conflictIds.has(request.id) ? 'Пересечение дат' : staffStatus(request)}
            </span>
          </td>
          <td role="cell">
            <a
              className="admin-card-link admin-row-action staff-row"
              href={'#/requests/' + request.id}
              aria-label={`Открыть заявку № ${request.id}`}
            >
              Открыть
            </a>
          </td>
        </tr>
      ))}
    </AdminTable>
  )
}
