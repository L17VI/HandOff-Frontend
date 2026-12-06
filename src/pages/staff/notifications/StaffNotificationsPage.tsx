import { useState } from 'react'
import type { InventoryItem } from '../../../features/equipment/model/inventory'
import type { StaffNotification } from '../../../features/notifications/model/staffNotifications'
import { formatNotificationDate } from '../../../features/notifications/model/presentation'
import { staffEquipmentNames } from '../../../features/requests/model/staffRequest'
import { needsReturnReview } from '../../../features/requests/model/staffReturn'
import { Icon } from '../../../shared/ui/Icon'
import { AdminHeading } from '../../admin/ui/AdminHeading'
import { AdminTable } from '../../admin/ui/AdminTable'

function notificationContent(notification: StaffNotification) {
  const { kind, request } = notification
  const href = `#/staff/requests/${request.id}`
  switch (kind) {
    case 'submitted':
      return {
        title: `Новая заявка № ${request.id}`,
        action: 'Открыть заявку',
        href,
        icon: 'clipboard',
      } as const
    case 'extension_requested': {
      const current =
        request.status === 'issued' &&
        request.extension &&
        request.history.find((entry) => entry.kind === 'extension_requested')?.at ===
          notification.at
      return {
        title: `Запрос на продление № ${request.id}`,
        action: current ? 'Рассмотреть' : 'Открыть заявку',
        href: current ? `${href}/extension` : href,
        icon: 'clock',
      } as const
    }
    case 'return_marked': {
      const review = needsReturnReview(request)
      return {
        title: `Студент отметил возврат по заявке № ${request.id}`,
        action: review ? 'Проверить возврат' : 'Посмотреть возврат',
        href: review || request.status === 'returned' ? `#/staff/returns/${request.id}` : href,
        icon: 'return',
      } as const
    }
  }
}

export function StaffNotificationsPage({
  notifications,
  inventory,
  readIds,
  onRead,
}: {
  notifications: StaffNotification[]
  inventory: InventoryItem[]
  readIds: ReadonlySet<string>
  onRead: (ids: string[]) => void
}) {
  const [unreadOnly, setUnreadOnly] = useState(false)
  const unread = notifications.filter(({ id }) => !readIds.has(id))
  const visible = unreadOnly ? unread : notifications

  return (
    <>
      <AdminHeading
        title="Уведомления"
        description="Новые заявки, запросы на продление и отметки о возврате."
      >
        <button
          type="button"
          className="admin-secondary staff-notifications-mark-all"
          disabled={unread.length === 0}
          onClick={() => onRead(unread.map(({ id }) => id))}
        >
          <Icon name="check" /> Прочитать все
        </button>
      </AdminHeading>
      <fieldset className="admin-catalog-groups">
        <legend className="sr-only">Показать уведомления</legend>
        <label>
          <input
            type="radio"
            name="notification-filter"
            checked={!unreadOnly}
            onChange={() => setUnreadOnly(false)}
          />
          <span>Все</span>
        </label>
        <label>
          <input
            type="radio"
            name="notification-filter"
            checked={unreadOnly}
            onChange={() => setUnreadOnly(true)}
          />
          <span>Непрочитанные ({unread.length})</span>
        </label>
      </fieldset>
      {visible.length ? (
        <AdminTable
          label="Уведомления лаборатории"
          headings={['Уведомление', 'Когда']}
        >
          {visible.map((notification) => {
            const { id, request, at } = notification
            const content = notificationContent(notification)
            return (
              <tr
                key={id}
                role="row"
              >
                <th
                  scope="row"
                  role="rowheader"
                >
                  <div className="admin-equipment">
                    <span
                      className="staff-notification-icon"
                      data-unread={!readIds.has(id) || undefined}
                    >
                      <Icon name={content.icon} />
                    </span>
                    <div>
                      <strong>{content.title}</strong>
                      <small>
                        {request.requester} / {staffEquipmentNames(request, inventory)}
                      </small>
                      {!readIds.has(id) && <span className="sr-only">Не прочитано</span>}
                    </div>
                  </div>
                </th>
                <td
                  role="cell"
                  data-label="Когда"
                >
                  <time dateTime={at}>{formatNotificationDate(at)}</time>
                </td>
                <td role="cell">
                  <a
                    className="admin-card-link admin-row-action"
                    href={content.href}
                    aria-label={`${content.action} № ${request.id}`}
                    onClick={() => onRead([id])}
                  >
                    {content.action}
                  </a>
                </td>
              </tr>
            )
          })}
        </AdminTable>
      ) : (
        <p
          className="admin-empty"
          role="status"
        >
          {unreadOnly ? 'Все уведомления прочитаны.' : 'Уведомлений пока нет.'}
        </p>
      )}
    </>
  )
}
