import { formatPeriod } from '../../features/equipment'
import { requestStatusLabels } from '../../features/requests'
import type { OverviewRequest } from '../../features/lab-overview/overviewMocks'
import { Modal } from '../../shared/ui/Modal'

export function BookingHistory({
  equipmentId,
  requests,
}: {
  equipmentId: string
  requests: OverviewRequest[]
}) {
  const entries = requests.filter((request) => request.equipmentIds.includes(equipmentId))

  return (
    <Modal
      title="История броней"
      trigger="История броней"
      triggerClassName="admin-secondary"
    >
      {entries.length === 0 ? (
        <p>Для этой позиции пока нет заявок.</p>
      ) : (
        <ul className="admin-dialog-list">
          {entries.map((request) => (
            <li key={request.id}>
              <strong>Заявка № {request.id}</strong>
              <span>
                {request.requester}, {formatPeriod(request.range)}
              </span>
              <span>
                {request.status === 'dispute'
                  ? 'Спор по возврату'
                  : requestStatusLabels[request.status]}
              </span>
              {request.ownerApproval && (
                <span>
                  {request.ownerApproval === 'confirmed'
                    ? 'Владелец согласовал'
                    : 'Согласование отложено'}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}
