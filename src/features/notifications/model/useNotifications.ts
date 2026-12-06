import { useState } from 'react'
import type { StudentRequest } from '../../requests'
import type { LabNotification } from './notification'
import { notificationMocks } from '../mocks/notifications'

export function useNotifications(requests: StudentRequest[]) {
  const [readIds, setReadIds] = useState(() =>
    notificationMocks.filter((entry) => entry.read).map((entry) => entry.id),
  )
  const decisions = requests.flatMap((request) =>
    request.history.flatMap<LabNotification>(({ kind, at, note }) => {
      if (
        kind !== 'approved' &&
        kind !== 'rejected' &&
        kind !== 'staff_cancelled' &&
        kind !== 'extension_approved' &&
        kind !== 'extension_rejected'
      ) {
        return []
      }
      if (
        notificationMocks.some(
          (entry) => entry.requestId === request.id && entry.kind === kind && entry.at === at,
        )
      ) {
        return []
      }
      return [
        { id: `${request.id}-${kind}-${at}`, requestId: request.id, at, kind, note, read: false },
      ]
    }),
  )
  const notifications = [...notificationMocks, ...decisions]
    .filter((entry) =>
      requests.some(
        (request) =>
          request.id === entry.requestId &&
          (entry.kind !== 'return_reminder' || request.status === 'issued'),
      ),
    )
    .map((entry) => ({ ...entry, read: readIds.includes(entry.id) }))
  const unreadCount = notifications.filter((entry) => !entry.read).length

  function markRead(id: string) {
    setReadIds((current) => (current.includes(id) ? current : [...current, id]))
  }

  function markAllRead() {
    setReadIds((current) => [...new Set([...current, ...notifications.map(({ id }) => id)])])
  }

  return { notifications, unreadCount, markRead, markAllRead }
}
