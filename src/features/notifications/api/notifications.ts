import { api } from '../../../shared/api/client'
import { flag, id, list, record, str, timestamp } from '../../../shared/api/decode'
import type { LabNotification } from '../model/notification'
export async function loadNotifications() {
  const result: LabNotification[] = []
  let page = 0
  while (true) {
    const data = record(await api('/notifications?size=100&page=' + page))
    for (const row of list(data.items)) {
      result.push({
        id: id(row.id),
        requestId: row.requestId ? id(row.requestId) : '',
        at: timestamp(row.createdAt),
        read: flag(row.isRead),
        title: str(row.title),
        description: str(row.message),
        kind:
          row.notificationType === 'REQUEST_APPROVED'
            ? 'approved'
            : row.notificationType === 'RETURN_REMINDER'
              ? 'return_reminder'
              : 'info',
      })
    }
    page++
    if (typeof data.totalPages !== 'number' || page >= data.totalPages) {
      return result
    }
  }
}

export function markNotificationsRead(id?: string) {
  return api('/notifications/' + (id ? id + '/read' : 'read-all'), id ? 'PATCH' : 'POST')
}
