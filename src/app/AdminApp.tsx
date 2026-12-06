import { useEffect, useState } from 'react'
import { AdminLayout, type AdminSection } from './layouts/AdminLayout'
import { AdminCatalogPage } from '../pages/admin/AdminCatalogPage'
import { AdminEquipmentPage } from '../pages/admin/AdminEquipmentPage'
import { LabOverviewPage } from '../pages/admin/LabOverviewPage'
import { StoragePage } from '../pages/admin/StoragePage'
import { UsersPage } from '../pages/admin/UsersPage'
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
}

const equipmentPath = '#/admin/catalog/'

function getAdminSection(route: string): AdminSection {
  if (route.startsWith(equipmentPath) || route === '#/admin/catalog') {
    return 'catalog'
  }
  if (route === '#/admin/storage') {
    return 'storage'
  }
  if (route === '#/admin/users') {
    return 'users'
  }
  return 'overview'
}

function updateList<T extends { id: string }>(items: T[], item: T) {
  return items.some((current) => current.id === item.id)
    ? items.map((current) => (current.id === item.id ? item : current))
    : [...items, item]
}

export function AdminApp({ onLogout }: { onLogout: () => void }) {
  const [route, setRoute] = useState(() => window.location.hash)
  const [inventory, setInventory] = useState(inventoryMocks)
  const [locations, setLocations] = useState(storageMocks)
  const [accounts, setAccounts] = useState(accountMocks)
  const [notice, setNotice] = useState('')
  const section = getAdminSection(route)
  const isEquipment = route.startsWith(equipmentPath)
  const item = isEquipment
    ? inventory.find((entry) => equipmentPath + encodeURIComponent(entry.id) === route)
    : undefined
  const title = isEquipment ? (item?.name ?? 'Оборудование не найдено') : titles[section]

  useEffect(() => {
    function updateRoute() {
      setRoute(window.location.hash)
      setNotice('')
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

  function saveItem(next: InventoryItem, previousId?: string) {
    setInventory((items) => updateList(items, next))
    setNotice(previousId ? 'Изменения сохранены.' : 'Оборудование добавлено в каталог.')
  }

  function saveLocation(location: StorageLocation) {
    setLocations((items) => updateList(items, location))
    setNotice('Место хранения сохранено.')
  }

  function saveAccount(account: Account) {
    setAccounts((items) => updateList(items, account))
    setNotice('Учётная запись сохранена.')
  }

  const editor = { inventory, locations, onSave: saveItem }
  let page = <LabOverviewPage {...editor} />
  if (isEquipment) {
    page = (
      <AdminEquipmentPage
        item={item}
        {...editor}
      />
    )
  } else if (section === 'catalog') {
    page = <AdminCatalogPage {...editor} />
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
        className={notice ? 'admin-notice' : 'sr-only'}
        role="status"
      >
        {notice}
      </p>
    </AdminLayout>
  )
}
