import { useEffect, useState } from 'react'
import { AdminLayout, type AdminSection } from './layouts/AdminLayout'
import { AdminCatalogPage } from '../pages/admin/AdminCatalogPage'
import { AdminEquipmentPage } from '../pages/admin/AdminEquipmentPage'
import { LabOverviewPage } from '../pages/admin/LabOverviewPage'
import { StoragePage } from '../pages/admin/StoragePage'
import { UsersPage } from '../pages/admin/UsersPage'
import { NewAccountPage } from '../pages/admin/NewAccountPage'
import { NewEquipmentPage } from '../pages/admin/NewEquipmentPage'
import { BookingSettingsPage } from '../pages/admin/BookingSettingsPage'
import { inventoryMocks } from '../features/equipment/mocks/inventory'
import type { InventoryItem } from '../features/equipment/model/inventory'
import { storageMocks } from '../features/storage/storageMocks'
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
}: {
  onLogout: () => void
  maxBookingDays: number
  onSaveBookingDays: (days: number) => void
}) {
  const [route, setRoute] = useState(() => window.location.hash)
  const [inventory, setInventory] = useState(inventoryMocks)
  const [locations, setLocations] = useState(storageMocks)
  const [accounts, setAccounts] = useState(accountMocks)
  const [notice, setNotice] = useState<{ route: string; message: string } | null>(null)
  const section = getAdminSection(route)
  const isEquipment = route.startsWith(equipmentPath)
  const item = isEquipment
    ? inventory.find((entry) => equipmentPath + encodeURIComponent(entry.id) === route)
    : undefined
  let title = titles[section]
  if (isEquipment) {
    title = item?.name ?? 'Оборудование не найдено'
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

  const editor = { inventory, locations, onSave: saveItem }
  const message = notice?.route === route ? notice.message : ''
  let page = <LabOverviewPage inventory={inventory} />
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
  } else if (isEquipment) {
    page = (
      <AdminEquipmentPage
        item={item}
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
