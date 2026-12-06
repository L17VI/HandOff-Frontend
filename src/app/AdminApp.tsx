import { getStaffNotifications } from '../features/notifications/model/staffNotifications'
import { StaffNotificationsPage } from '../pages/staff/notifications/StaffNotificationsPage'
import { StaffExtensionPage } from '../pages/staff/requests/StaffExtensionPage'
import { useLabEvents, type LabEvent } from '../features/events'
import { StaffReturnsPage } from '../pages/staff/returns/StaffReturnsPage'
import { ReturnReviewPage, staffReturnsHref } from '../pages/staff/returns/ReturnReviewPage'
import { StaffEventsPage, staffEventsHref } from '../pages/staff/events/StaffEventsPage'
import { NewStaffEventPage, StaffEventPage } from '../pages/staff/events/StaffEventPage'
import { needsReturnReview } from '../features/requests/model/staffReturn'
import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { AdminLayout, type AdminSection } from './layouts/AdminLayout'
import { AdminCatalogPage } from '../pages/admin/AdminCatalogPage'
import { AdminEquipmentPage } from '../pages/admin/AdminEquipmentPage'
import { LabOverviewPage } from '../pages/admin/LabOverviewPage'
import { StoragePage } from '../pages/admin/StoragePage'
import { UsersPage } from '../pages/admin/UsersPage'
import { NewAccountPage } from '../pages/admin/NewAccountPage'
import { NewEquipmentPage } from '../pages/admin/NewEquipmentPage'
import { AccessStoragePage } from '../pages/admin/AccessStoragePage'
import { CloseBookingPage } from '../pages/admin/CloseBookingPage'
import type { OverviewRequest } from '../features/lab-overview/overviewMocks'
import { decideStaffRequest, type StaffDecision } from '../features/requests/model/staffRequest'
import { StaffQueuePage, staffRequestsHref } from '../pages/admin/requests/StaffQueuePage'
import { StaffRequestPage } from '../pages/admin/requests/StaffRequestPage'
import { RejectRequestPage } from '../pages/admin/requests/RejectRequestPage'
import { AdminBackLink } from '../pages/admin/ui/AdminBackLink'
import { BookingSettingsPage } from '../pages/admin/BookingSettingsPage'
import {
  canCloseBooking,
  canReopenBooking,
  type InventoryItem,
} from '../features/equipment/model/inventory'
import type { StorageLocation } from '../features/storage/storage'
import { accountMocks } from '../features/users/mocks/accounts'
import type { Account } from '../features/users/model/account'
import './styles/admin.css'

const titles: Record<AdminSection, string> = {
  overview: 'Обзор лаборатории',
  requests: 'Заявки',
  notifications: 'Уведомления',
  returns: 'Выдача и возврат',
  events: 'Мероприятия',
  catalog: 'Каталог',
  storage: 'Места хранения',
  users: 'Пользователи',
  settings: 'Настройки бронирования',
  management: 'Управление доступом и хранением',
}

const equipmentPath = '#/admin/catalog/'
const newEquipmentRoute = '#/admin/equipment/new'
const newAccountRoute = '#/admin/users/new'

function getAdminSection(route: string): AdminSection {
  if (route === '#/staff/notifications') {
    return 'notifications'
  }
  if (route === staffReturnsHref || route.startsWith(`${staffReturnsHref}/`)) {
    return 'returns'
  }
  if (route === staffEventsHref || route.startsWith(`${staffEventsHref}/`)) {
    return 'events'
  }
  if (route === staffRequestsHref || route.startsWith(`${staffRequestsHref}/`)) {
    return 'requests'
  }
  if (
    route.startsWith(equipmentPath) ||
    route === '#/admin/catalog' ||
    route === newEquipmentRoute
  ) {
    return 'catalog'
  }
  if (route === '#/admin/storage') {
    return 'storage'
  }
  if (route === '#/admin/users' || route === newAccountRoute) {
    return 'users'
  }
  if (route === '#/admin/settings') {
    return 'settings'
  }
  if (route === '#/admin/management') {
    return 'management'
  }
  return 'overview'
}

function updateList<T extends { id: string }>(items: T[], item: T) {
  return items.some((current) => current.id === item.id)
    ? items.map((current) => (current.id === item.id ? item : current))
    : [...items, item]
}

export function AdminApp({
  role,
  requests,
  onSaveRequests,
  onLogout,
  maxBookingDays,
  onSaveBookingDays,
  inventory,
  setInventory,
  locations,
  setLocations,
  onCreateEvent,
}: {
  onCreateEvent: (event: LabEvent) => void
  role: 'admin' | 'curator'
  requests: OverviewRequest[]
  onSaveRequests: (requests: OverviewRequest[]) => void
  onLogout: () => void
  maxBookingDays: number
  onSaveBookingDays: (days: number) => void
  inventory: InventoryItem[]
  setInventory: Dispatch<SetStateAction<InventoryItem[]>>
  locations: StorageLocation[]
  setLocations: Dispatch<SetStateAction<StorageLocation[]>>
}) {
  const [route, setRoute] = useState(() => window.location.hash)
  const [accounts, setAccounts] = useState(accountMocks)
  const [notice, setNotice] = useState<{ route: string; message: string; focusId?: string } | null>(
    null,
  )
  const [readNotificationIds, setReadNotificationIds] = useState<Set<string>>(() => new Set())
  const notifications = getStaffNotifications(requests)
  const unreadCount = notifications.filter(({ id }) => !readNotificationIds.has(id)).length
  const events = useLabEvents()
  const routeSection = getAdminSection(route)
  const section =
    role === 'curator' && !['requests', 'returns', 'events', 'notifications'].includes(routeSection)
      ? 'requests'
      : routeSection
  const returnId = route.startsWith(`${staffReturnsHref}/`)
    ? route.slice(staffReturnsHref.length + 1)
    : ''
  const returnRequest = requests.find(
    (entry) => entry.id === returnId && (needsReturnReview(entry) || entry.status === 'returned'),
  )
  const eventId = route.startsWith(`${staffEventsHref}/`)
    ? route.slice(staffEventsHref.length + 1)
    : ''
  const labEvent = events.find((entry) => entry.id === eventId)
  const requestRoute = route.match(/^#\/staff\/requests\/(\d+)(?:\/(reject|extension))?$/)
  const staffRequest = requestRoute && requests.find((entry) => entry.id === requestRoute[1])
  const isEquipment = route.startsWith(equipmentPath)
  const isClosingBooking = isEquipment && route.endsWith('/close-booking')
  const itemRoute = isClosingBooking ? route.slice(0, -'/close-booking'.length) : route
  const item = isEquipment
    ? inventory.find((entry) => equipmentPath + encodeURIComponent(entry.id) === itemRoute)
    : undefined
  const requestAction = requestRoute?.[2]
  let title = titles[section]
  if (section === 'requests' && requestRoute) {
    title = staffRequest
      ? `${requestAction === 'reject' ? 'Отклонить заявку' : requestAction === 'extension' ? 'Продление заявки' : 'Заявка'} № ${staffRequest.id}`
      : 'Заявка не найдена'
  } else if (section === 'returns' && returnId) {
    title = returnRequest ? `Возврат по заявке № ${returnId}` : 'Возврат не найден'
  } else if (section === 'events' && eventId) {
    title = eventId === 'new' ? 'Новое мероприятие' : (labEvent?.name ?? 'Мероприятие не найдено')
  } else if (role === 'admin' && isEquipment) {
    title = isClosingBooking
      ? 'Закрыть оборудование для брони'
      : (item?.name ?? 'Оборудование не найдено')
  } else if (role === 'admin' && route === newEquipmentRoute) {
    title = 'Новое оборудование'
  } else if (role === 'admin' && route === newAccountRoute) {
    title = 'Новая учётная запись'
  }

  useEffect(() => {
    function updateRoute() {
      const nextRoute = window.location.hash
      setRoute(nextRoute)
      setNotice((current) => (current?.route === nextRoute ? current : null))
    }
    window.addEventListener('hashchange', updateRoute)
    return () => window.removeEventListener('hashchange', updateRoute)
  }, [])

  useEffect(() => {
    document.title = `${title} | handoff`
  }, [title])

  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('admin-main')?.focus({ preventScroll: true })
  }, [route])

  useEffect(() => {
    if (notice?.route === route && notice.focusId) {
      document.getElementById(notice.focusId)?.focus()
    }
  }, [notice, route])

  function showNotice(message: string, destination = route, focusId?: string) {
    setNotice({ route: destination, message, focusId })
    if (destination !== route) {
      window.location.hash = destination
    }
  }

  function saveItem(next: InventoryItem, previousId?: string) {
    setInventory((items) => updateList(items, next))
    if (previousId) {
      showNotice('Изменения сохранены.')
    } else {
      showNotice(
        'Оборудование добавлено в каталог.',
        `${equipmentPath}${encodeURIComponent(next.id)}`,
      )
    }
  }

  function saveLocation(location: StorageLocation) {
    setLocations((items) => updateList(items, location))
    showNotice('Место хранения сохранено.')
  }

  function saveAccount(account: Account) {
    setAccounts((items) => updateList(items, account))
    if (route === newAccountRoute) {
      showNotice('Учётная запись создана.', '#/admin/users')
    } else {
      showNotice('Учётная запись сохранена.')
    }
  }

  function saveBookingDays(days: number) {
    onSaveBookingDays(days)
    showNotice('Настройки бронирования сохранены.')
  }

  function closeBooking(current: InventoryItem, reason: string) {
    if (!canCloseBooking(current)) {
      return
    }
    setInventory((items) =>
      items.map((item) =>
        item.id === current.id && canCloseBooking(item)
          ? { ...item, bookingClosureReason: reason }
          : item,
      ),
    )
    showNotice(
      'Оборудование закрыто для новых броней.',
      `${equipmentPath}${encodeURIComponent(current.id)}`,
    )
  }

  function reopenBooking(current: InventoryItem) {
    if (!canReopenBooking(current)) {
      return
    }
    setInventory((items) =>
      items.map((item) =>
        item.id === current.id && canReopenBooking(item)
          ? {
              ...item,
              bookingClosureReason: undefined,
              status: item.status === 'closed' ? 'available' : item.status,
            }
          : item,
      ),
    )
    showNotice('Оборудование снова открыто для брони.')
  }

  function saveOwnerApproval(
    id: string,
    ownerApproval: NonNullable<OverviewRequest['ownerApproval']>,
  ) {
    onSaveRequests(
      requests.map((request) => (request.id === id ? { ...request, ownerApproval } : request)),
    )
    showNotice(
      ownerApproval === 'confirmed' ? 'Согласие владельца отмечено.' : 'Согласование отложено.',
    )
  }

  function decide(id: string, decision: StaffDecision) {
    const result = decideStaffRequest(requests, inventory, id, decision, new Date().toISOString())
    if ('error' in result) {
      return result.error
    }
    const notices: Record<StaffDecision['type'], string> = {
      approve: 'Заявка одобрена.',
      reject: 'Заявка отклонена. Причина сохранена.',
      cancel: 'Заявка отменена.',
      approve_extension: 'Продление одобрено.',
      reject_extension: 'Продление отклонено.',
    }
    onSaveRequests(result.requests)
    const destination = `${staffRequestsHref}/${id}`
    if (decision.type === 'approve') {
      showNotice('', destination, 'staff-decision-result')
    } else {
      showNotice(
        notices[decision.type],
        destination,
        decision.type === 'cancel' ? 'admin-main' : undefined,
      )
    }
    return undefined
  }

  function saveReturn(next: OverviewRequest) {
    onSaveRequests(updateList(requests, next))
    if (next.status === 'dispute') {
      showNotice('', route, 'staff-decision-result')
    } else {
      showNotice('Возврат подтверждён.')
    }
  }

  function createEvent(event: LabEvent) {
    onCreateEvent(event)
    showNotice('Мероприятие создано.', `${staffEventsHref}/${event.id}`)
  }

  const editor = { inventory, locations, onSave: saveItem }
  const message = notice?.route === route ? notice.message : ''
  let page = (
    <LabOverviewPage
      inventory={inventory}
      requests={requests}
    />
  )
  if (section === 'notifications') {
    page = (
      <StaffNotificationsPage
        notifications={notifications}
        inventory={inventory}
        readIds={readNotificationIds}
        onRead={(ids) => setReadNotificationIds((current) => new Set([...current, ...ids]))}
      />
    )
  } else if (section === 'requests') {
    if (staffRequest) {
      page =
        requestAction === 'extension' ? (
          <StaffExtensionPage
            key={staffRequest.id}
            request={staffRequest}
            requests={requests}
            inventory={inventory}
            onDecision={decide}
          />
        ) : requestAction === 'reject' ? (
          <RejectRequestPage
            key={staffRequest.id}
            request={staffRequest}
            inventory={inventory}
            onReject={(reason) => decide(staffRequest.id, { type: 'reject', reason })}
          />
        ) : (
          <StaffRequestPage
            key={staffRequest.id}
            request={staffRequest}
            requests={requests}
            inventory={inventory}
            locations={locations}
            onDecision={decide}
          />
        )
    } else if (requestRoute) {
      page = (
        <>
          <AdminBackLink
            href={staffRequestsHref}
            label="Все заявки"
          />
          <div className="admin-empty">
            <h1>Заявка не найдена</h1>
          </div>
        </>
      )
    } else {
      page = (
        <StaffQueuePage
          requests={requests}
          inventory={inventory}
        />
      )
    }
  } else if (section === 'returns') {
    page = returnRequest ? (
      <ReturnReviewPage
        key={returnRequest.id}
        request={returnRequest}
        inventory={inventory}
        locations={locations}
        onSave={saveReturn}
      />
    ) : returnId ? (
      <>
        <AdminBackLink
          href={staffReturnsHref}
          label="К выдаче и возврату"
        />
        <h1 className="admin-empty">Возврат не найден</h1>
      </>
    ) : (
      <StaffReturnsPage
        requests={requests}
        inventory={inventory}
      />
    )
  } else if (section === 'events') {
    page =
      eventId === 'new' ? (
        <NewStaffEventPage onSave={createEvent} />
      ) : labEvent ? (
        <StaffEventPage
          event={labEvent}
          requests={requests}
          inventory={inventory}
        />
      ) : eventId ? (
        <>
          <AdminBackLink
            href={staffEventsHref}
            label="К мероприятиям"
          />
          <h1 className="admin-empty">Мероприятие не найдено</h1>
        </>
      ) : (
        <StaffEventsPage requests={requests} />
      )
  } else if (route === newEquipmentRoute) {
    page = <NewEquipmentPage {...editor} />
  } else if (route === newAccountRoute) {
    page = (
      <NewAccountPage
        accounts={accounts}
        onSave={saveAccount}
      />
    )
  } else if (section === 'settings') {
    page = (
      <BookingSettingsPage
        maxBookingDays={maxBookingDays}
        onSave={saveBookingDays}
      />
    )
  } else if (section === 'management') {
    page = (
      <AccessStoragePage
        inventory={inventory}
        accounts={accounts}
        locations={locations}
        requests={requests}
        onSaveAccount={saveAccount}
        onSaveLocation={saveLocation}
        onSaveEquipment={(next) => saveItem(next, next.id)}
        onOwnerApproval={saveOwnerApproval}
      />
    )
  } else if (isClosingBooking) {
    page = (
      <CloseBookingPage
        key={itemRoute}
        item={item}
        requests={requests}
        onCloseBooking={closeBooking}
      />
    )
  } else if (isEquipment) {
    page = (
      <AdminEquipmentPage
        item={item}
        requests={requests}
        onReopenBooking={reopenBooking}
        {...editor}
      />
    )
  } else if (section === 'catalog') {
    page = (
      <AdminCatalogPage
        inventory={inventory}
        locations={locations}
      />
    )
  } else if (section === 'storage') {
    page = (
      <StoragePage
        inventory={inventory}
        locations={locations}
        onSave={saveLocation}
      />
    )
  } else if (section === 'users') {
    page = (
      <UsersPage
        accounts={accounts}
        onSave={saveAccount}
      />
    )
  }

  return (
    <AdminLayout
      page={section}
      role={role}
      onLogout={onLogout}
      unreadCount={unreadCount}
    >
      {page}
      <p
        className={message ? 'admin-notice' : 'sr-only'}
        role="status"
      >
        {message}
      </p>
    </AdminLayout>
  )
}
