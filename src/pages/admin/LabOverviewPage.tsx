import { formatPeriod } from '../../features/equipment'
import { getPendingConflicts } from '../../features/requests/model/staffRequest'
import { MetricContent } from './ui/MetricContent'
import { Icon, type IconName } from '../../shared/ui/Icon'
import { Modal } from '../../shared/ui/Modal'
import {
  attentionLabels,
  getOverviewEntries,
  getOverviewAttention,
  type LabMetric,
  type OverviewRequest,
} from '../../features/lab-overview/overviewMocks'
import type { InventoryItem } from '../../features/equipment/model/inventory'
import type { EquipmentEditorProps } from './EquipmentEditor'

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

function equipmentName(request: OverviewRequest, inventory: InventoryItem[]) {
  return inventory.find((item) => item.id === request.equipmentIds[0])?.name ?? 'Оборудование'
}

function RequestSummary({
  request,
  inventory,
}: {
  request: OverviewRequest
  inventory: InventoryItem[]
}) {
  return (
    <a
      className="admin-request-card-link"
      href={`#/staff/${request.status === 'dispute' ? 'returns' : 'requests'}/${request.id}`}
      aria-label={`Открыть заявку № ${request.id}, ${request.requester}`}
    >
      <div className="admin-request-card-copy">
        <strong>
          № {request.id} / {equipmentName(request, inventory)}
        </strong>
        <span>
          {request.requester} / {formatPeriod(request.range)}
        </span>
        {request.note && <span>{request.note}</span>}
        {request.ownerApproval && (
          <span>
            {request.ownerApproval === 'confirmed'
              ? 'Владелец согласовал'
              : 'Согласование отложено'}
          </span>
        )}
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
  inventory,
}: {
  metric: Metric
  requests: OverviewRequest[]
  inventory: InventoryItem[]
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
              <RequestSummary
                request={request}
                inventory={inventory}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p>Пока нет записей.</p>
      )}
    </Modal>
  )
}

export function LabOverviewPage({
  inventory,
  requests,
}: Pick<EquipmentEditorProps, 'inventory'> & { requests: OverviewRequest[] }) {
  return (
    <>
      <header className="admin-page-heading">
        <div>
          <h1>Обзор лаборатории</h1>
          <p>Что требует решения и у кого сейчас оборудование.</p>
        </div>
      </header>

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
              inventory={inventory}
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
                const item = inventory.find((entry) => entry.id === request.equipmentIds[0])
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
                        {item?.image && (
                          <img
                            src={item.image}
                            alt=""
                            width="48"
                            height="36"
                          />
                        )}
                        <div>
                          <strong>{equipmentName(request, inventory)}</strong>
                          <small>
                            № {request.id}
                            {related && ` и № ${related.id}`}
                            <a
                              className="admin-item-link"
                              href={`#/staff/${request.status === 'dispute' ? 'returns' : 'requests'}/${request.id}`}
                            >
                              Открыть заявку
                            </a>
                            {request.note && ` / ${request.note}`}
                          </small>
                        </div>
                      </div>
                    </th>
                    <td
                      role="cell"
                      data-label="Ответственный"
                    >
                      {request.requester}
                      {related && `, ${related.requester}`}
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
                            <RequestSummary
                              request={request}
                              inventory={inventory}
                            />
                          </li>
                          {related && (
                            <li>
                              <RequestSummary
                                request={related}
                                inventory={inventory}
                              />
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
