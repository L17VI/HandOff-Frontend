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
import { overviewRequests, type OverviewRequest } from '../features/lab-overview/overviewMocks'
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
  onLogout,
  maxBookingDays,
  onSaveBookingDays,
  inventory,
  setInventory,
  locations,
  setLocations,
}: {
  onLogout: () => void
  maxBookingDays: number
  onSaveBookingDays: (days: number) => void
  inventory: InventoryItem[]
  setInventory: Dispatch<SetStateAction<InventoryItem[]>>
  locations: StorageLocation[]
  setLocations: Dispatch<SetStateAction<StorageLocation[]>>
}) {
  const [route, setRoute] = useState(() => window.location.hash)
  const [requests, setRequests] = useState(overviewRequests)
  const [accounts, setAccounts] = useState(accountMocks)
  const [notice, setNotice] = useState<{ route: string; message: string } | null>(null)
  const section = getAdminSection(route)
  const isEquipment = route.startsWith(equipmentPath)
  const isClosingBooking = isEquipment && route.endsWith('/close-booking')
  const itemRoute = isClosingBooking ? route.slice(0, -'/close-booking'.length) : route
  const item = isEquipment
    ? inventory.find((entry) => equipmentPath + encodeURIComponent(entry.id) === itemRoute)
    : undefined
  let title = titles[section]
  if (isEquipment) {
    title = isClosingBooking
      ? 'Закрыть оборудование для брони'
      : (item?.name ?? 'Оборудование не найдено')
  } else if (route === newEquipmentRoute) {
    title = 'Новое оборудование'
  } else if (route === newAccountRoute) {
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

  function showNotice(message: string, destination = route) {
    setNotice({ route: destination, message })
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
    setRequests((items) =>
      items.map((request) => (request.id === id ? { ...request, ownerApproval } : request)),
    )
    showNotice(
      ownerApproval === 'confirmed' ? 'Согласие владельца отмечено.' : 'Согласование отложено.',
    )
  }

  const editor = { inventory, locations, onSave: saveItem }
  const message = notice?.route === route ? notice.message : ''
  let page = (
    <LabOverviewPage
      inventory={inventory}
      requests={requests}
    />
  )
  if (route === newEquipmentRoute) {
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
      onLogout={onLogout}
      requests={requests}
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
