import { Icon, type IconName } from '../../shared/ui/Icon'
import { Modal } from '../../shared/ui/Modal'
import {
  attentionLabels,
  getOverviewEntries,
  type LabMetric,
  type OverviewRequest,
} from '../../features/lab-overview/overviewMocks'
import type { InventoryItem } from '../../features/equipment/model/inventory'
import type { EquipmentEditorProps } from './EquipmentEditor'

const metrics: { key: LabMetric; title: string; caption: string; icon: IconName }[] = [
  { key: 'pending', title: 'На рассмотрении', caption: 'Заявки ждут решения', icon: 'clipboard' },
  { key: 'issued', title: 'Техника на руках', caption: 'Выданные позиции', icon: 'box' },
  { key: 'overdue', title: 'Просрочки', caption: 'Срок возврата истёк', icon: 'clock' },
  { key: 'dispute', title: 'Споры по возврату', caption: 'Нужно проверить комплект', icon: 'info' },
]

function equipmentName(request: OverviewRequest, inventory: InventoryItem[]) {
  return inventory.find((item) => item.id === request.equipmentId)?.name ?? 'Оборудование'
}

function RequestSummary({
  request,
  inventory,
}: {
  request: OverviewRequest
  inventory: InventoryItem[]
}) {
  return (
    <>
      <strong>
        № {request.id} · {equipmentName(request, inventory)}
      </strong>
      <span>
        {request.requester} · {request.due}
      </span>
      {request.note && <span>{request.note}</span>}
      {request.ownerApproval && (
        <span>
          {request.ownerApproval === 'confirmed' ? 'Владелец согласовал' : 'Согласование отложено'}
        </span>
      )}
    </>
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
        {metrics.map(({ key, title, caption, icon }) => {
          const entries = getOverviewEntries(key, requests)
          return (
            <Modal
              key={key}
              title={title}
              triggerClassName={`admin-metric admin-metric-${key}`}
              trigger={
                <>
                  <span className="admin-metric-title">
                    {title}
                    <span className="admin-metric-icon">
                      <Icon name={icon} />
                    </span>
                  </span>
                  <strong className="admin-metric-number">{entries.length}</strong>
                  <span className="admin-metric-caption">
                    {caption}
                    <Icon name="arrow" />
                  </span>
                </>
              }
            >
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
            </Modal>
          )
        })}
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
                if (!request.attention) {
                  return null
                }
                const item = inventory.find((entry) => entry.id === request.equipmentId)
                const related = requests.find((entry) => entry.id === request.relatedRequestId)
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
                            {request.note && ` · ${request.note}`}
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
                      {request.due}
                    </td>
                    <td
                      role="cell"
                      data-label="Статус"
                    >
                      <span
                        className="admin-badge"
                        data-status={request.attention}
                      >
                        {attentionLabels[request.attention]}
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
