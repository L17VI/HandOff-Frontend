import type { OverviewRequest } from '../../features/lab-overview/overviewMocks'
import { Modal } from '../../shared/ui/Modal'

export function BookingHistory({
  equipmentId,
  requests,
}: {
  equipmentId: string
  requests: OverviewRequest[]
}) {
  const entries = requests.filter((request) => request.equipmentId === equipmentId)
  const labels = { pending: 'На рассмотрении', issued: 'Выдана', dispute: 'Спор по возврату' }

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
                {request.requester}, {request.due}
              </span>
              <span>{labels[request.status]}</span>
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
