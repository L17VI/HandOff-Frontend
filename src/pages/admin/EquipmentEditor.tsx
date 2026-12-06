import { useState, type FormEvent } from 'react'
import { Icon } from '../../shared/ui/Icon'
import { Modal } from '../../shared/ui/Modal'
import {
  getInventoryOptions,
  inventoryStatuses,
  type InventoryItem,
  type InventoryStatus,
} from '../../features/equipment/model/inventory'

export type SaveInventoryItem = (item: InventoryItem, previousId?: string) => void

interface EquipmentEditorProps {
  item?: InventoryItem
  inventory: InventoryItem[]
  onSave: SaveInventoryItem
}

const editableStatuses: InventoryStatus[] = ['available', 'closed', 'draft', 'archived']

export function EquipmentEditor({ item, inventory, onSave }: EquipmentEditorProps) {
  const [formKey, setFormKey] = useState(0)
  const isOperationalStatus = item?.status === 'issued' || item?.status === 'inspection'
  const statuses = isOperationalStatus ? [item.status] : editableStatuses
  const label = item ? 'Изменить' : 'Добавить оборудование'

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const field = (name: string) => String(values.get(name) ?? '').trim()
    const id = item?.id ?? field('id')
    const status = statuses.find((option) => option === field('status'))

    for (const [name, message] of [
      ['id', 'Введите инвентарный номер.'],
      ['name', 'Введите название.'],
      ['category', 'Укажите категорию.'],
      ['storage', 'Укажите место хранения.'],
    ]) {
      const input = form.elements.namedItem(name)
      if (input instanceof HTMLInputElement && !field(name)) {
        input.setCustomValidity(message)
        input.reportValidity()
        return
      }
    }

    const idInput = form.elements.namedItem('id')
    if (
      !item &&
      inventory.some((entry) => entry.id.toLowerCase() === id.toLowerCase()) &&
      idInput instanceof HTMLInputElement
    ) {
      idInput.setCustomValidity('Этот инвентарный номер уже есть в каталоге.')
      idInput.reportValidity()
      return
    }

    const quantity = field('quantity')
    const quantityInput = form.elements.namedItem('quantity')
    if (!quantity && status === 'available' && quantityInput instanceof HTMLInputElement) {
      quantityInput.setCustomValidity('Укажите количество для открытой позиции.')
      quantityInput.reportValidity()
      return
    }

    if (!status) {
      return
    }

    onSave(
      {
        id,
        name: field('name'),
        model: field('model'),
        category: field('category'),
        storage: field('storage'),
        quantity: quantity ? Number(quantity) : null,
        status,
        image: item?.image,
      },
      item?.id,
    )
    form.closest('dialog')?.close()
  }

  return (
    <Modal
      title={item ? `Оборудование № ${item.id}` : label}
      trigger={
        item ? (
          label
        ) : (
          <>
            <Icon name="plus" />
            {label}
          </>
        )
      }
      triggerClassName={item ? 'admin-row-action' : 'admin-primary'}
      triggerLabel={item ? `Изменить оборудование № ${item.id}` : undefined}
      onClose={() => setFormKey((key) => key + 1)}
    >
      <form
        className="admin-editor"
        key={formKey}
        onSubmit={save}
        onInput={(event) => {
          if (event.target instanceof HTMLInputElement) {
            event.target.setCustomValidity('')
          }
        }}
        onChange={(event) => {
          const quantity = event.currentTarget.elements.namedItem('quantity')
          if (event.target instanceof HTMLSelectElement && quantity instanceof HTMLInputElement) {
            quantity.setCustomValidity('')
          }
        }}
      >
        <label>
          Инвентарный номер
          <input
            name="id"
            required
            readOnly={Boolean(item)}
            maxLength={24}
            defaultValue={item?.id}
          />
        </label>
        <label>
          Название
          <input
            name="name"
            required
            maxLength={120}
            defaultValue={item?.name}
          />
        </label>
        <label>
          Модель
          <input
            name="model"
            maxLength={80}
            defaultValue={item?.model}
          />
        </label>
        <label>
          Категория
          <input
            name="category"
            required
            list="inventory-categories"
            maxLength={80}
            defaultValue={item?.category}
          />
        </label>
        <label>
          Место хранения
          <input
            name="storage"
            required
            list="inventory-locations"
            maxLength={120}
            defaultValue={item?.storage}
          />
        </label>
        <label>
          Количество
          <input
            name="quantity"
            type="number"
            min="1"
            max="9999"
            step="1"
            defaultValue={item?.quantity ?? ''}
          />
        </label>
        <label>
          Статус
          <select
            name="status"
            defaultValue={item?.status ?? 'draft'}
          >
            {statuses.map((status) => (
              <option
                key={status}
                value={status}
              >
                {inventoryStatuses[status]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="admin-primary"
        >
          {item ? 'Сохранить изменения' : 'Добавить в каталог'}
        </button>
      </form>
    </Modal>
  )
}

export function InventorySuggestions({ inventory }: { inventory: InventoryItem[] }) {
  return (
    <>
      <datalist id="inventory-categories">
        {getInventoryOptions(inventory, 'category').map((category) => (
          <option
            key={category}
            value={category}
          />
        ))}
      </datalist>
      <datalist id="inventory-locations">
        {getInventoryOptions(inventory, 'storage').map((storage) => (
          <option
            key={storage}
            value={storage}
          />
        ))}
      </datalist>
    </>
  )
}
