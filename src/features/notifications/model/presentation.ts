import type { IconName } from '../../../shared/ui/Icon'
import type { LabNotification } from './notification'
export interface NotificationItem extends LabNotification {
  icon: IconName
  dateLabel: string
}
const dateFormat = new Intl.DateTimeFormat('ru', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Vladivostok',
})
export function getNotificationItems(notifications: LabNotification[]): NotificationItem[] {
  return notifications.map((entry) => ({
    ...entry,
    icon: entry.kind === 'approved' ? 'check' : entry.kind === 'return_reminder' ? 'clock' : 'info',
    dateLabel: dateFormat.format(new Date(entry.at)),
  }))
}
