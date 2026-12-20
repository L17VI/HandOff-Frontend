import { useEffect, useState } from 'react'
import { StudentLayout } from './layouts/StudentLayout'
import type { UserProfile } from '../features/users'
import type { LabEvent } from '../features/events'
import { useQueue } from '../features/requests'
import {
  NotificationPopover,
  useNotifications,
  getNotificationItems,
} from '../features/notifications'
import { ProfilePage } from '../pages/profile/ProfilePage'
import { NotificationsPage } from '../pages/student/notifications/NotificationsPage'
import { QueuePage } from '../pages/staff/requests/QueuePage'
import { StaffEvents } from '../pages/staff/events/StaffEvents'
import { signOut } from '../shared/api/client'
import { Management } from '../pages/admin/Management'
import './styles/staff.css'

export function StaffApp({
  switchView,
  user,
  initialEvents,
}: {
  switchView: () => void
  user: UserProfile
  initialEvents: LabEvent[]
}) {
  const [route, setRoute] = useState(() => window.location.hash)
  const [events, setEvents] = useState(initialEvents)
  const requestId = route.match(/^#\/requests\/(\d+)$/)?.[1]
  const queue = useQueue(requestId)
  const limited = user.role === 'eventCurator'
  const requests = limited
    ? queue.requests.filter((item) => user.eventIds.includes(item.eventId))
    : queue.requests
  const { notifications, markRead, markAllRead, error } = useNotifications(queue.requests)
  const items = getNotificationItems(notifications)
  const section =
    route === '#/admin' || route.startsWith('#/admin/')
      ? 'admin'
      : route === '#/profile'
        ? 'profile'
        : route === '#/notifications'
          ? 'notifications'
          : route === '#/events'
            ? 'events'
            : 'requests'

  useEffect(() => {
    function navigate() {
      setRoute(window.location.hash)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    const titles = {
      admin: 'Управление',
      profile: 'Профиль',
      events: 'Мероприятия',
      requests: 'Заявки',
      notifications: 'Уведомления',
    }
    document.title = (requestId ? 'Заявка № ' + requestId : titles[section]) + ' | handoff'
    document.getElementById('main')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [section, requestId, route])
  function save(item: LabEvent) {
    setEvents((current) => [item, ...current.filter((entry) => entry.id !== item.id)])
    queue.refresh()
  }
  let page = (
    <QueuePage
      {...queue}
      requests={requests}
      admin={user.role === 'admin'}
      requestId={requestId}
    />
  )
  if (section === 'admin' && user.role !== 'student') {
    page = (
      <Management
        role={user.role}
        events={events}
        requests={requests}
        route={route}
      />
    )
  } else if (section === 'profile') {
    page = (
      <ProfilePage
        switchView={switchView}
        user={user}
        onLogout={signOut}
      />
    )
  } else if (section === 'notifications') {
    page = (
      <NotificationsPage
        notifications={items}
        onRead={markRead}
        onReadAll={markAllRead}
      />
    )
  } else if (section === 'events') {
    page = (
      <StaffEvents
        events={limited ? events.filter((item) => user.eventIds.includes(item.id)) : events}
        canEdit={!limited}
        onSave={save}
      />
    )
  } else if (!requestId && !['', '#/', '#/requests'].includes(route)) {
    page = (
      <div className="staff-page">
        <p>Страница недоступна.</p>
        <a href="#/requests">Все заявки</a>
      </div>
    )
  }
  return (
    <StudentLayout
      user={user}
      activeSection={section}
      notificationControl={
        <NotificationPopover
          items={items}
          onRead={markRead}
          onReadAll={markAllRead}
        />
      }
    >
      {error && <p role="alert">{error}</p>}
      {queue.error && (
        <p role="alert">
          {queue.error}{' '}
          <button
            type="button"
            className="underline"
            onClick={queue.refresh}
          >
            Повторить
          </button>
        </p>
      )}
      {page}
    </StudentLayout>
  )
}
