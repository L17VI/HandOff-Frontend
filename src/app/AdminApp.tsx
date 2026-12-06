import { useEffect, useState } from 'react'
import { AdminLayout } from './layouts/AdminLayout'
import { AdminCatalogPage } from '../pages/admin/AdminCatalogPage'
import { LabOverviewPage } from '../pages/admin/LabOverviewPage'
import { inventoryMocks } from '../features/equipment/mocks/inventory'
import type { InventoryItem } from '../features/equipment/model/inventory'
import { InventorySuggestions } from '../pages/admin/EquipmentEditor'
import './styles/admin.css'

export function AdminApp({ onLogout }: { onLogout: () => void }) {
  const [route, setRoute] = useState(() => window.location.hash)
  const [inventory, setInventory] = useState(inventoryMocks)
  const [notice, setNotice] = useState('')
  const page = route === '#/admin/catalog' ? 'catalog' : 'overview'

  useEffect(() => {
    function updateRoute() {
      setRoute(window.location.hash)
      setNotice('')
    }
    window.addEventListener('hashchange', updateRoute)
    return () => window.removeEventListener('hashchange', updateRoute)
  }, [])

  useEffect(() => {
    document.title = `${page === 'catalog' ? 'Каталог' : 'Обзор лаборатории'} | handoff`
    window.scrollTo(0, 0)
    document.getElementById('admin-main')?.focus({ preventScroll: true })
  }, [page])

  function saveItem(item: InventoryItem, previousId?: string) {
    setInventory((items) =>
      previousId
        ? items.map((current) => (current.id === previousId ? item : current))
        : [...items, item],
    )
    setNotice(previousId ? 'Изменения сохранены.' : 'Оборудование добавлено в каталог.')
  }

  return (
    <AdminLayout
      page={page}
      onLogout={onLogout}
    >
      {page === 'catalog' ? (
        <AdminCatalogPage
          inventory={inventory}
          onSave={saveItem}
        />
      ) : (
        <LabOverviewPage
          inventory={inventory}
          onSave={saveItem}
        />
      )}
      <InventorySuggestions inventory={inventory} />
      <p
        className={notice ? 'admin-notice' : 'sr-only'}
        role="status"
      >
        {notice}
      </p>
    </AdminLayout>
  )
}
