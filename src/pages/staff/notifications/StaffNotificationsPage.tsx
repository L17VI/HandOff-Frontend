import { useState } from 'react'
import type { NotificationItem } from '../../../features/notifications'
import { Icon } from '../../../shared/ui/Icon'
import { AdminHeading } from '../../admin/ui/AdminHeading'
import { AdminTable } from '../../admin/ui/AdminTable'

export function StaffNotificationsPage({
  notifications,
  onRead,
  onReadAll,
}: {
  notifications: NotificationItem[]
  onRead: (id: string) => void
  onReadAll: () => void
}) {
  const [unreadOnly, setUnreadOnly] = useState(false)
  const unread = notifications.filter((entry) => !entry.read)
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
          onClick={onReadAll}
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
            const { id, at, requestId } = notification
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
                      data-unread={!notification.read || undefined}
                    >
                      <Icon name={notification.icon} />
                    </span>
                    <div>
                      <strong>{notification.title}</strong>
                      <small>{notification.description}</small>
                      {!notification.read && <span className="sr-only">Не прочитано</span>}
                    </div>
                  </div>
                </th>
                <td
                  role="cell"
                  data-label="Когда"
                >
                  <time dateTime={at}>{notification.dateLabel}</time>
                </td>
                <td role="cell">
                  {requestId ? (
                    <a
                      className="admin-card-link admin-row-action"
                      href={'#/requests/' + requestId}
                      onClick={() => onRead(id)}
                    >
                      Заявка № {requestId}
                    </a>
                  ) : (
                    !notification.read && (
                      <button
                        className="admin-row-action"
                        type="button"
                        onClick={() => onRead(id)}
                      >
                        Прочитано
                      </button>
                    )
                  )}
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
