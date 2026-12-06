import { equipmentMocks, formatPeriod, type Equipment } from '../../equipment'
import { formatDay } from '../../equipment/model/availability'
import type { StudentRequest } from '../../requests'
import type { IconName } from '../../../shared/ui/Icon'
import type { LabNotification } from './notification'

export interface NotificationItem extends LabNotification {
  title: string
  description: string
  icon: IconName
  dateLabel: string
}

const icons: Record<LabNotification['kind'], IconName> = {
  return_reminder: 'clock',
  approved: 'check',
  returned: 'return',
  rejected: 'info',
  staff_cancelled: 'info',
  extension_approved: 'check',
  extension_rejected: 'info',
}
const dateFormat = new Intl.DateTimeFormat('ru', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Vladivostok',
})

export function formatNotificationDate(at: string) {
  return dateFormat.format(new Date(at))
}

function getNotificationContent(
  { kind, note }: LabNotification,
  request: StudentRequest,
  equipment: Equipment[],
) {
  switch (kind) {
    case 'approved': {
      const places = [
        ...new Set(
          equipment
            .filter((item) => request.equipmentIds.includes(item.id))
            .map(({ location }) => location)
            .filter(Boolean),
        ),
      ]
      const period = `Оборудование зарезервировали на ${formatPeriod(request.range)}.`
      return {
        title: `Заявку № ${request.id} одобрили`,
        description: places.length ? `${period} Где забрать: ${places.join(', ')}.` : period,
      }
    }
    case 'staff_cancelled':
      return {
        title: `Заявку № ${request.id} отменили`,
        description: note ?? 'Откройте заявку, чтобы узнать подробности.',
      }
    case 'rejected':
      return {
        title: `Заявку № ${request.id} отклонили`,
        description:
          note ?? request.rejectionReason ?? 'Откройте заявку, чтобы узнать подробности.',
      }
    case 'extension_approved':
      return {
        title: `Заявку № ${request.id} продлили`,
        description: note
          ? `Новый период брони: ${note}.`
          : 'Проверьте новую дату возврата в заявке.',
      }
    case 'extension_rejected':
      return {
        title: `Продление заявки № ${request.id} отклонили`,
        description: note ?? 'Прежний срок возврата сохраняется.',
      }
    case 'returned':
      return {
        title: `Возврат по заявке № ${request.id} подтверждён`,
        description: 'Сотрудник лаборатории проверил и принял комплект.',
      }
    case 'return_reminder': {
      const equipment = request.equipmentIds
        .map((id) => equipmentMocks.find((item) => item.id === id)?.name ?? `Предмет № ${id}`)
        .join(', ')

      return {
        title: `Верните комплект ${formatDay(request.range.end)}`,
        description: `${equipment}. Заявка № ${request.id}.`,
      }
    }
  }
}

export function getNotificationItems(
  notifications: LabNotification[],
  requests: StudentRequest[],
  equipment: Equipment[] = equipmentMocks,
): NotificationItem[] {
  return notifications
    .flatMap((notification) => {
      const request = requests.find((entry) => entry.id === notification.requestId)
      if (!request) {
        return []
      }
      return [
        {
          ...notification,
          ...getNotificationContent(notification, request, equipment),
          icon: icons[notification.kind],
          dateLabel: formatNotificationDate(notification.at),
        },
      ]
    })
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}
