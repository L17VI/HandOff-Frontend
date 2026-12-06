import {
  getInventoryStatus,
  inventoryStatuses,
  type InventoryItem,
} from '../../features/equipment/model/inventory'
import type { OverviewRequest } from '../../features/lab-overview/overviewMocks'
import { AdminBackLink } from './ui/AdminBackLink'
import { AdminHeading } from './ui/AdminHeading'
import { EquipmentForm, type EquipmentEditorProps } from './EquipmentEditor'

export function AdminEquipmentPage({
  item,
  ...editor
}: EquipmentEditorProps & {
  item?: InventoryItem
  requests: OverviewRequest[]
  onReopenBooking: (item: InventoryItem) => void
}) {
  const status = item && getInventoryStatus(item)

  return (
    <>
      <AdminBackLink
        href="#/admin/catalog"
        label="В каталог"
      />
      {item && status ? (
        <>
          <AdminHeading
            title={item.name}
            description={`Инвентарный № ${item.id}`}
          >
            <span
              className="admin-badge"
              data-status={status}
            >
              {status === 'available' ? 'Открыто для брони' : inventoryStatuses[status]}
            </span>
          </AdminHeading>
          <EquipmentForm
            key={`${item.id}-${item.status}-${item.bookingClosureReason ?? ''}`}
            item={item}
            {...editor}
          />
        </>
      ) : (
        <div className="admin-empty">
          <h1>Оборудование не найдено</h1>
        </div>
      )}
    </>
  )
}
