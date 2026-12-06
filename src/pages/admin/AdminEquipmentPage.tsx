import { inventoryStatuses, type InventoryItem } from '../../features/equipment/model/inventory'
import { Icon } from '../../shared/ui/Icon'
import { AdminHeading } from './ui/AdminHeading'
import { EquipmentForm, type EquipmentEditorProps } from './EquipmentEditor'

export function AdminEquipmentPage({
  item,
  ...editor
}: EquipmentEditorProps & { item?: InventoryItem }) {
  return (
    <>
      <a
        className="admin-back-link"
        href="#/admin/catalog"
      >
        <Icon name="arrow" />В каталог
      </a>
      {item ? (
        <>
          <AdminHeading
            title={item.name}
            description={`Инвентарный № ${item.id}`}
          >
            <span
              className="admin-badge"
              data-status={item.status}
            >
              {item.status === 'available' ? 'Открыто для брони' : inventoryStatuses[item.status]}
            </span>
          </AdminHeading>
          <EquipmentForm
            key={item.id}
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
