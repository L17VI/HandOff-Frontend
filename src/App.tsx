import { PasswordForm } from './features/auth/PasswordForm'
import { useEffect, useState } from 'react'
import { StudentLayout } from './app/layouts/StudentLayout'
import { CatalogPage } from './pages/student/catalog/CatalogPage'
import { EquipmentPage } from './pages/student/equipment/EquipmentPage'

import { useRequests } from './features/requests'
import { NewRequestPage } from './pages/student/requests/NewRequestPage'
import { RequestsPage } from './pages/student/requests/RequestsPage'
import { RequestSentPage } from './pages/student/requests/RequestSentPage'
import { RequestDetailPage } from './pages/student/requests/RequestDetailPage'
import { ReturnEquipmentPage } from './pages/student/requests/ReturnEquipmentPage'
import { EventsPage } from './pages/student/events/EventsPage'
import { type LabEvent } from './features/events'

import {
  useNotifications,
  getNotificationItems,
  NotificationPopover,
} from './features/notifications'
import { NotificationsPage } from './pages/student/notifications/NotificationsPage'
import { ProfilePage } from './pages/profile/ProfilePage'
import { LoginPage } from './pages/login/LoginPage'
import { hasSession, signOut } from './shared/api/client'
import { StudentProvider, type StudentData } from './app/StudentData'
import { StaffApp } from './app/StaffApp'
import './app/styles/account.css'
const resetPage = `${import.meta.env.BASE_URL}#/reset-password`

function passwordResetToken() {
  const { hash, pathname, search } = window.location
  const [path, query] = hash.split('?')
  if (path === '#/reset-password' || pathname === `${import.meta.env.BASE_URL}reset-password`) {
    return new URLSearchParams(query ?? search).get('token') ?? ''
  }
  return null
}
function App() {
  const [resetToken, setResetToken] = useState(passwordResetToken)
  useEffect(() => {
    function handleLink() {
      const token = passwordResetToken()
      if (token) {
        window.history.replaceState(null, '', resetPage)
      }
      setResetToken(token)
    }
    if (passwordResetToken() !== null) {
      window.history.replaceState(null, '', resetPage)
    }
    window.addEventListener('hashchange', handleLink)
    return () => window.removeEventListener('hashchange', handleLink)
  }, [])
  const [signedIn, setSignedIn] = useState(hasSession)
  const [personal, setPersonal] = useState(
    () => hasSession() && sessionStorage.getItem('handoff:view') === 'personal',
  )
  function switchView() {
    const next = !personal
    sessionStorage.setItem('handoff:view', next ? 'personal' : 'staff')
    window.location.hash = '/'
    setPersonal(next)
  }
  useEffect(() => {
    const reset = () => {
      setSignedIn(false)
      setPersonal(false)
      sessionStorage.removeItem('handoff:view')
    }
    window.addEventListener('handoff:logout', reset)
    return () => window.removeEventListener('handoff:logout', reset)
  }, [])
  if (resetToken !== null) {
    return (
      <main className="mx-auto max-w-lg px-5 py-12">
        <PasswordForm
          mode="confirm"
          token={resetToken}
          onBack={() => {
            window.location.hash = signedIn ? '/' : '/login'
            setResetToken(null)
          }}
        />
      </main>
    )
  }
  return signedIn ? (
    <StudentProvider
      key={String(personal)}
      personal={personal}
    >
      {(data) =>
        data.user.role === 'student' || (personal && data.user.canBook) ? (
          <StudentApp
            data={data}
            switchView={switchView}
          />
        ) : (
          <StaffApp
            switchView={switchView}
            user={data.user}
            initialEvents={data.events}
          />
        )
      }
    </StudentProvider>
  ) : (
    <LoginPage onSignIn={() => setSignedIn(true)} />
  )
}
function StudentApp({ data, switchView }: { data: StudentData; switchView: () => void }) {
  const { user, catalog } = data
  const [route, setRoute] = useState(() => window.location.hash)
  const {
    syncError,
    draft,
    setDraft,
    requests,
    addEquipment,
    removeEquipment,
    submitRequest,
    actOnRequest,
  } = useRequests(data.requests)
  const [range, setRange] = useState(draft.range)
  const events = data.events.map((event) => ({
    ...event,
    bookings: requests
      .filter(
        (request) =>
          request.eventId === event.id &&
          ['approved', 'issued', 'overdue'].includes(request.status),
      )
      .flatMap((request) =>
        request.equipmentIds.map((equipmentId) => ({ equipmentId, range: request.range })),
      ),
  }))
  const { error, notifications, markRead, markAllRead } = useNotifications(requests)
  const notificationItems = getNotificationItems(notifications)
  const routePath = route.split('?')[0]
  const isNewRequest = routePath === '#/requests/new'
  const isRequests = routePath === '#/requests'
  const isEvents = routePath === '#/events'
  const isProfile = routePath === '#/profile'
  const isNotifications = routePath === '#/notifications'
  const catalogEvent = events.find(
    (event) =>
      event.id === draft.eventId &&
      event.id === new URLSearchParams(route.split('?')[1]).get('event'),
  )
  const sentRequestId = routePath.match(/^#\/requests\/(\d+)\/sent$/)?.[1]
  const requestId = routePath.match(/^#\/requests\/(\d+)$/)?.[1]
  const returnRequestId = routePath.match(/^#\/requests\/(\d+)\/return$/)?.[1]
  const equipmentId = routePath.startsWith('#/equipment/')
    ? routePath.slice('#/equipment/'.length)
    : null
  const item = catalog.find((equipment) => equipment.id === equipmentId)

  function getPageTitle() {
    if (item) {
      return item.name
    }
    if (isProfile) {
      return 'Профиль'
    }
    if (isNotifications) {
      return 'Уведомления'
    }
    if (isEvents) {
      return 'Мероприятия'
    }
    if (isNewRequest) {
      return 'Новая заявка'
    }
    if (returnRequestId) {
      return 'Возврат оборудования'
    }
    if (sentRequestId) {
      return 'Заявка отправлена'
    }
    if (requestId) {
      return `Заявка № ${requestId}`
    }
    if (isRequests) {
      return 'Мои заявки'
    }
    return 'Каталог оборудования'
  }

  function getActiveSection() {
    if (isProfile) {
      return 'profile'
    }
    if (isNotifications) {
      return 'notifications'
    }
    if (isEvents) {
      return 'events'
    }
    if (isNewRequest || isRequests || sentRequestId || requestId || returnRequestId) {
      return 'requests'
    }
    return 'catalog'
  }

  const pageTitle = getPageTitle()

  useEffect(() => {
    const handleRoute = () => setRoute(window.location.hash)
    window.addEventListener('hashchange', handleRoute)
    return () => window.removeEventListener('hashchange', handleRoute)
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('main')?.focus({ preventScroll: true })
    document.title = `${pageTitle} | handoff`
  }, [route, pageTitle])

  function chooseEvent(event: LabEvent) {
    setRange(event.range)
    setDraft((current) => ({
      ...current,
      eventId: event.id,
      range: { ...event.range },
      location: event.venue,
      usageLocationType: event.kind === 'external' ? 'EXTERNAL_VENUE' : 'OTHER',
    }))
  }

  let page = (
    <CatalogPage
      key={catalogEvent?.id ?? 'catalog'}
      event={catalogEvent}
      range={range}
      onRange={setRange}
    />
  )
  if (routePath.startsWith('#/staff') || routePath.startsWith('#/admin')) {
    page = <p role="alert">Этот раздел доступен сотрудникам лаборатории.</p>
  } else if (isNotifications) {
    page = (
      <NotificationsPage
        notifications={notificationItems}
        onRead={markRead}
        onReadAll={markAllRead}
      />
    )
  } else if (isProfile) {
    page = (
      <ProfilePage
        personal
        switchView={switchView}
        hasDraft={draft.equipmentIds.length > 0}
        user={user}
        onLogout={signOut}
      />
    )
  } else if (isEvents) {
    page = (
      <EventsPage
        events={events}
        onChooseEquipment={chooseEvent}
      />
    )
  } else if (isNewRequest) {
    page = (
      <NewRequestPage
        trusted={user.trusted}
        events={events}
        draft={draft}
        onChange={setDraft}
        onRemove={removeEquipment}
        onSubmit={submitRequest}
      />
    )
  } else if (isRequests) {
    page = (
      <RequestsPage
        draft={draft}
        requests={requests}
      />
    )
  } else if (sentRequestId) {
    page = <RequestSentPage request={requests.find((request) => request.id === sentRequestId)} />
  } else if (requestId) {
    page = (
      <RequestDetailPage
        key={requestId}
        request={requests.find((request) => request.id === requestId)}
        onAction={actOnRequest}
      />
    )
  } else if (returnRequestId) {
    page = (
      <ReturnEquipmentPage
        key={returnRequestId}
        request={requests.find((request) => request.id === returnRequestId)}
        onAction={actOnRequest}
      />
    )
  } else if (equipmentId) {
    page = item ? (
      <EquipmentPage
        key={item.id}
        item={item}
        draftIds={draft.equipmentIds}
        draftRange={draft.range}
        bookingRange={range.start && range.end && range.start <= range.end ? range : draft.range}
        onAdd={(id, period, quantity) => {
          setRange(period)
          addEquipment(id, period, quantity)
        }}
      />
    ) : (
      <div className="catalog-empty">
        <h1>Оборудование не найдено</h1>
        <a href="#/">Вернуться в каталог</a>
      </div>
    )
  }

  return (
    <StudentLayout
      personal
      user={user}
      notificationControl={
        <NotificationPopover
          items={notificationItems}
          onRead={markRead}
          onReadAll={markAllRead}
        />
      }
      draftCount={draft.equipmentIds.length}
      activeSection={getActiveSection()}
    >
      {(error || syncError) && <p role="alert">{error || syncError}</p>}
      {page}
    </StudentLayout>
  )
}

export default App
