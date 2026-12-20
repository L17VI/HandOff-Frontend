import { formatPeriod } from '../../features/equipment'
import { MetricContent } from './ui/MetricContent'
import { Icon, type IconName } from '../../shared/ui/Icon'
import { Modal } from '../../shared/ui/Modal'
import {
  attentionLabels,
  getPendingConflicts,
  getOverviewEntries,
  getOverviewAttention,
  type LabMetric,
  type OverviewRequest,
} from '../../features/lab-overview/overview'
interface Metric {
  key: LabMetric
  title: string
  icon: IconName
}

const metrics: Metric[] = [
  { key: 'pending', title: 'На рассмотрении', icon: 'clipboard' },
  { key: 'issued', title: 'Техника на руках', icon: 'box' },
  { key: 'overdue', title: 'Просрочки', icon: 'clock' },
  { key: 'dispute', title: 'Споры по возврату', icon: 'info' },
]

function equipmentName(request: OverviewRequest) {
  return request.items.map((item) => item.name).join(', ')
}
function RequestSummary({ request }: { request: OverviewRequest }) {
  return (
    <a
      className="admin-request-card-link"
      href={`#/staff/${request.status === 'dispute' ? 'returns' : 'requests'}/${request.id}`}
      aria-label={`Открыть заявку № ${request.id}, ${request.applicant}`}
    >
      <div className="admin-request-card-copy">
        <strong>
          № {request.id} / {equipmentName(request)}
        </strong>
        <span>
          {request.applicant} / {formatPeriod(request.range)}
        </span>
        {request.comment && <span>{request.comment}</span>}
        {request.ownerApproval && <span>Нужно согласование владельца</span>}
        <span className="admin-request-card-action">Открыть заявку</span>
      </div>
      <span
        className="admin-request-card-arrow"
        aria-hidden="true"
      >
        <Icon name="arrow" />
      </span>
    </a>
  )
}

function OverviewMetric({
  metric: { key, title, icon },
  requests,
}: {
  metric: Metric
  requests: OverviewRequest[]
}) {
  const entries = getOverviewEntries(key, requests)

  return (
    <Modal
      title={title}
      triggerClassName={`admin-metric admin-metric-${key}`}
      triggerLabel={`${title}, ${entries.length}`}
      trigger={
        <MetricContent
          title={title}
          count={entries.length}
          icon={icon}
        />
      }
    >
      {entries.length ? (
        <ul className="admin-dialog-list">
          {entries.map((request) => (
            <li key={request.id}>
              <RequestSummary request={request} />
            </li>
          ))}
        </ul>
      ) : (
        <p>Пока нет записей.</p>
      )}
    </Modal>
  )
}

export function LabOverviewPage({ requests }: { requests: OverviewRequest[] }) {
  return (
    <>
      <section
        className="admin-metrics"
        aria-label="Состояние лаборатории"
      >
        <div className="admin-metrics-grid">
          {metrics.map((metric) => (
            <OverviewMetric
              key={metric.key}
              metric={metric}
              requests={requests}
            />
          ))}
        </div>
      </section>

      <section
        className="admin-section"
        aria-labelledby="needs-attention"
      >
        <h2 id="needs-attention">Нужно разобраться</h2>
        <div className="admin-table-frame">
          <table
            role="table"
            className="admin-table"
            aria-labelledby="needs-attention"
          >
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col">Оборудование и заявка</th>
                <th scope="col">Ответственный</th>
                <th scope="col">Вернуть до</th>
                <th scope="col">Статус</th>
                <th scope="col">
                  <span className="sr-only">Действия</span>
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {requests.map((request) => {
                const attention = getOverviewAttention(request, requests)
                if (!attention) {
                  return null
                }

                const related = getPendingConflicts(request, requests)[0]
                return (
                  <tr
                    role="row"
                    key={request.id}
                  >
                    <th
                      scope="row"
                      role="rowheader"
                    >
                      <div className="admin-equipment">
                        <div>
                          <strong>{equipmentName(request)}</strong>
                          <small>
                            № {request.id}
                            {related && ` и № ${related.id}`}
                            <a
                              className="admin-item-link"
                              href={`#/staff/${request.status === 'dispute' ? 'returns' : 'requests'}/${request.id}`}
                            >
                              Открыть заявку
                            </a>
                            {request.comment && ` / ${request.comment}`}
                          </small>
                        </div>
                      </div>
                    </th>
                    <td
                      role="cell"
                      data-label="Ответственный"
                    >
                      {request.applicant}
                      {related && `, ${related.applicant}`}
                    </td>
                    <td
                      role="cell"
                      data-label="Вернуть до"
                    >
                      {formatPeriod(request.range)}
                    </td>
                    <td
                      role="cell"
                      data-label="Статус"
                    >
                      <span
                        className="admin-badge"
                        data-status={attention}
                      >
                        {attentionLabels[attention]}
                      </span>
                    </td>
                    <td role="cell">
                      <Modal
                        title={related ? 'Заявки на одни даты' : `Заявка № ${request.id}`}
                        trigger="Подробнее"
                        triggerClassName="admin-row-action"
                        triggerLabel={`Подробнее о заявке № ${request.id}`}
                      >
                        <ul className="admin-dialog-list">
                          <li>
                            <RequestSummary request={request} />
                          </li>
                          {related && (
                            <li>
                              <RequestSummary request={related} />
                            </li>
                          )}
                        </ul>
                      </Modal>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section
        className="admin-quick-actions"
        aria-labelledby="quick-actions"
      >
        <h2 id="quick-actions">Быстрые действия</h2>
        <div>
          <a
            className="admin-primary"
            href="#/admin/equipment/new"
          >
            <Icon name="plus" />
            Добавить оборудование
          </a>
          <a
            className="admin-secondary"
            href="#/admin/storage"
          >
            <Icon name="pin" /> Места хранения
          </a>
        </div>
      </section>
    </>
  )
}
