import { blocksBookingAfterReturn } from './features/requests/model/staffReturn'
import { staffOnlyRequests } from './features/lab-overview/overviewMocks'
import {
  countsAsEventBooking,
  isReserved,
  toStaffRequest,
  type StaffRequest,
} from './features/requests/model/staffRequest'
import { requestMocks } from './features/requests/mocks/requests'
import type { StudentRequest } from './features/requests'
import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { StudentLayout } from './app/layouts/StudentLayout'
import { CatalogPage } from './pages/student/catalog/CatalogPage'
import { EquipmentPage } from './pages/student/equipment/EquipmentPage'
import type { Equipment } from './features/equipment'
import { inventoryMocks } from './features/equipment/mocks/inventory'
import { getStudentEquipment } from './features/equipment/model/studentInventory'
import { storageMocks } from './features/storage/storageMocks'
import { defaultMaxBookingDays, useRequests } from './features/requests'
import { NewRequestPage } from './pages/student/requests/NewRequestPage'
import { RequestsPage } from './pages/student/requests/RequestsPage'
import { RequestSentPage } from './pages/student/requests/RequestSentPage'
import { RequestDetailPage } from './pages/student/requests/RequestDetailPage'
import { ReturnEquipmentPage } from './pages/student/requests/ReturnEquipmentPage'
import { EventsPage } from './pages/student/events/EventsPage'
import { eventMocks, LabEventsContext, useLabEvents, type LabEvent } from './features/events'
import { currentUserMock } from './features/users'
import {
  useNotifications,
  getNotificationItems,
  NotificationPopover,
} from './features/notifications'
import { NotificationsPage } from './pages/student/notifications/NotificationsPage'
import { ProfilePage } from './pages/profile/ProfilePage'
import { LoginPage } from './pages/login/LoginPage'
import { useDemoSession } from './features/auth/model/demoSession'
import { AdminApp } from './app/AdminApp'
import './app/styles/account.css'

function App() {
  const { role, signIn, signOut } = useDemoSession()
  const [maxBookingDays, setMaxBookingDays] = useState(defaultMaxBookingDays)
  const [inventory, setInventory] = useState(inventoryMocks)
  const [locations, setLocations] = useState(storageMocks)
  const [events, setEvents] = useState(eventMocks)

  const [studentRequests, setStudentRequests] = useState(requestMocks)
  const [otherRequests, setOtherRequests] = useState(staffOnlyRequests)
  const staffRequests = [
    ...studentRequests.map((request) => toStaffRequest(request, currentUserMock.name)),
    ...otherRequests,
  ]

  function saveStaffRequests(next: StaffRequest[]) {
    const studentIds = new Set(studentRequests.map(({ id }) => id))
    setOtherRequests(next.filter(({ id }) => !studentIds.has(id)))
    setStudentRequests((current) =>
      current.map((request) => {
        const updated = next.find(({ id }) => id === request.id)
        if (!updated) {
          return request
        }
        const {
          status,
          range,
          history,
          extension,
          rejectionReason,
          ownerApproval,
          returnInspection,
        } = updated
        return {
          ...request,
          status,
          range,
          history,
          extension,
          rejectionReason,
          ownerApproval,
          returnInspection,
        }
      }),
    )
  }

  const labEvents = events.map((event) => ({
    ...event,
    bookings: staffRequests
      .filter((request) => request.eventId === event.id && countsAsEventBooking(request))
      .flatMap(({ equipmentIds, range }) =>
        equipmentIds.map((equipmentId) => ({ equipmentId, range })),
      ),
  }))

  return (
    <LabEventsContext value={labEvents}>
      {role === 'admin' || role === 'curator' ? (
        <AdminApp
          role={role}
          requests={staffRequests}
          onSaveRequests={saveStaffRequests}
          onLogout={signOut}
          maxBookingDays={maxBookingDays}
          onSaveBookingDays={setMaxBookingDays}
          inventory={inventory}
          setInventory={setInventory}
          locations={locations}
          setLocations={setLocations}
          onCreateEvent={(event) => setEvents((current) => [...current, event])}
        />
      ) : role === 'student' ? (
        <StudentApp
          onLogout={signOut}
          maxBookingDays={maxBookingDays}
          equipment={getStudentEquipment(inventory, locations).map((item) => ({
            ...item,
            status: staffRequests.some((request) => blocksBookingAfterReturn(request, item.id))
              ? 'closed'
              : item.status,
            reservedRanges: staffRequests
              .filter((request) => isReserved(request) && request.equipmentIds.includes(item.id))
              .map(({ range }) => range),
          }))}
          studentRequests={studentRequests}
          setStudentRequests={setStudentRequests}
          lastRequestId={Math.max(0, ...staffRequests.map(({ id }) => Number(id)))}
        />
      ) : (
        <LoginPage onSignIn={signIn} />
      )}
    </LabEventsContext>
  )
}

function StudentApp({
  onLogout,
  maxBookingDays,
  equipment,
  studentRequests,
  setStudentRequests,
  lastRequestId,
}: {
  onLogout: () => void
  maxBookingDays: number
  equipment: Equipment[]
  studentRequests: StudentRequest[]
  setStudentRequests: Dispatch<SetStateAction<StudentRequest[]>>
  lastRequestId: number
}) {
  const [route, setRoute] = useState(() => window.location.hash)
  const { draft, setDraft, requests, addEquipment, removeEquipment, submitRequest, actOnRequest } =
    useRequests(maxBookingDays, equipment, studentRequests, setStudentRequests, lastRequestId)
  const { notifications, markRead, markAllRead } = useNotifications(requests)
  const notificationItems = getNotificationItems(notifications, requests, equipment)
  const routePath = route.split('?')[0]
  const isNewRequest = routePath === '#/requests/new'
  const isRequests = routePath === '#/requests'
  const isEvents = routePath === '#/events'
  const isProfile = routePath === '#/profile'
  const isNotifications = routePath === '#/notifications'
  const events = useLabEvents()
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
  const item = equipment.find((equipment) => equipment.id === equipmentId)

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
    setDraft((current) => ({
      ...current,
      eventId: event.id,
      range: { ...event.range },
      location: event.venue,
    }))
  }

  let page = (
    <CatalogPage
      equipment={equipment}
      key={catalogEvent?.id ?? 'catalog'}
      event={catalogEvent}
    />
  )
  if (isNotifications) {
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
        user={currentUserMock}
        onLogout={onLogout}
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
        draft={draft}
        maxBookingDays={maxBookingDays}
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
        equipment={equipment}
        key={requestId}
        request={requests.find((request) => request.id === requestId)}
        onAction={actOnRequest}
      />
    )
  } else if (returnRequestId) {
    page = (
      <ReturnEquipmentPage
        equipment={equipment}
        key={returnRequestId}
        request={requests.find((request) => request.id === returnRequestId)}
        onAction={actOnRequest}
      />
    )
  } else if (equipmentId) {
    page = item ? (
      <EquipmentPage
        equipment={equipment}
        key={item.id}
        item={item}
        draftIds={draft.equipmentIds}
        bookingRange={draft.range}
        onAdd={addEquipment}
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
      user={currentUserMock}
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
      {page}
    </StudentLayout>
  )
}

export default App
