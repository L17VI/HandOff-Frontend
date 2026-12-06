import type { StaffRequest } from '../../requests/model/staffRequest'

export function getStaffNotifications(requests: StaffRequest[]) {
  return requests
    .flatMap((request) =>
      request.history.flatMap(({ kind, at }) => {
        if (kind !== 'submitted' && kind !== 'extension_requested' && kind !== 'return_marked') {
          return []
        }
        return [{ id: `${request.id}-${kind}-${at}`, kind, at, request }]
      }),
    )
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}

export type StaffNotification = ReturnType<typeof getStaffNotifications>[number]
