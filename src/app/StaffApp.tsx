import { loadEvents } from '../features/events'
import { message } from '../shared/api/client'
import { useEffect, useState } from 'react'
import { AdminLayout, type AdminSection } from './layouts/AdminLayout'
import { StaffReturnsPage } from '../pages/staff/returns/StaffReturnsPage'
import './styles/admin.css'
import type { UserProfile } from '../features/users'
import type { LabEvent } from '../features/events'
import { useQueue } from '../features/requests'
import {
  NotificationPopover,
  useNotifications,
  getNotificationItems,
} from '../features/notifications'
import { ProfilePage } from '../pages/profile/ProfilePage'
import { StaffNotificationsPage } from '../pages/staff/notifications/StaffNotificationsPage'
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
  const [hash, setRoute] = useState(() => window.location.hash)
  const [eventError, setEventError] = useState('')
  const [events, setEvents] = useState(initialEvents)
  const route = hash
    .replace(/^#\/staff\//, '#/')
    .replace(/^#\/admin\/catalog$/, '#/admin/models')
    .replace(/^#\/admin\/management$/, '#/admin/units')
  const eventId = route.match(/^#\/events\/(\d+)$/)?.[1]
  const returns = route === '#/returns' || route.startsWith('#/returns/')
  const requestId = route.match(/^#\/(?:requests|returns)\/(\d+)(?:\/extension)?$/)?.[1]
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
          : eventId || route === '#/events'
            ? 'events'
            : 'requests'

  const adminPages: AdminSection[] = [
    'overview',
    'users',
    'storage',
    'units',
    'settings',
    'archive',
    'models',
    'categories',
    'recommendations',
  ]
  const currentPage =
    adminPages.find((id) => route === '#/admin/' + id) ?? (limited ? 'units' : 'overview')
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
    document.title =
      (requestId ? 'Заявка № ' + requestId : returns ? 'Выдача и возврат' : titles[section]) +
      ' | handoff'
    document.getElementById('main')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [section, requestId, route, returns])
  async function refreshEvents() {
    try {
      setEvents(await loadEvents())
      setEventError('')
      queue.refresh()
    } catch (reason) {
      setEventError(message(reason))
    }
  }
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
  if (route === '#/returns') {
    page = <StaffReturnsPage requests={requests} />
  } else if (section === 'admin' && user.role !== 'student') {
    page = (
      <Management
        refreshEvents={refreshEvents}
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
      <StaffNotificationsPage
        notifications={items}
        onRead={markRead}
        onReadAll={markAllRead}
      />
    )
  } else if (section === 'events') {
    page = (
      <StaffEvents
        admin={user.role === 'admin'}
        refreshEvents={refreshEvents}
        requests={requests}
        eventId={eventId}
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
    <AdminLayout
      user={user}
      page={returns ? 'returns' : section === 'admin' ? currentPage : section}
      onLogout={signOut}
      notificationControl={
        <NotificationPopover
          items={items}
          onRead={markRead}
          onReadAll={markAllRead}
        />
      }
    >
      {eventError && (
        <p role="alert">
          {eventError}{' '}
          <button
            type="button"
            onClick={refreshEvents}
          >
            Повторить
          </button>
        </p>
      )}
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
    </AdminLayout>
  )
}
