import { useState, type FormEvent } from 'react'
import { Icon } from '../../shared/ui/Icon'
import {
  bookingTasks,
  canCloseBooking,
  canReopenBooking,
  isBookingClosed,
  equipmentConditions,
  equipmentOwners,
  getEditableInventoryStatuses,
  inventoryStatuses,
  type InventoryItem,
  type InventoryStatus,
} from '../../features/equipment/model/inventory'
import { categories as equipmentCategories } from '../../features/equipment'
import { EquipmentPhoto, type EquipmentPhotoState } from './EquipmentPhoto'
import { formatStorage, type StorageLocation } from '../../features/storage/storage'
import type { OverviewRequest } from '../../features/lab-overview/overviewMocks'
import { BookingHistory } from './BookingHistory'
import { AdminSelect } from './ui/AdminSelect'
import { clearFieldError, readFormFields, reportFieldError } from './ui/adminForm'

export interface EquipmentEditorProps {
  inventory: InventoryItem[]
  locations: StorageLocation[]
  onSave: (item: InventoryItem, previousId?: string) => void
}

export function EquipmentForm({
  item,
  locations,
  inventory,
  onSave,
  requests = [],
  onReopenBooking,
}: EquipmentEditorProps & {
  item?: InventoryItem
  requests?: OverviewRequest[]
  onReopenBooking?: (item: InventoryItem) => void
}) {
  const [status, setStatus] = useState<InventoryStatus>(item?.status ?? 'available')
  const [photo, setPhoto] = useState<EquipmentPhotoState>({ status: 'empty' })
  const statuses = getEditableInventoryStatuses(item)
  const categories = [
    ...new Set([...equipmentCategories.slice(1), ...inventory.map((entry) => entry.category)]),
  ]
  const compatibleItems = inventory.filter(
    (entry) =>
      entry.id !== item?.id && (entry.status !== 'archived' || entry.id === item?.compatibleItemId),
  )

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (photo.status === 'loading') {
      return
    }
    const form = event.currentTarget
    const field = readFormFields(form)
    const id = item?.id ?? field('id')
    if (!id || (!item && inventory.some((entry) => entry.id.toLowerCase() === id.toLowerCase()))) {
      reportFieldError(
        form,
        'id',
        id ? 'Этот инвентарный номер уже есть в каталоге.' : 'Введите инвентарный номер.',
      )
      return
    }

    for (const [name, message] of [
      ['name', 'Введите название.'],
      ['category', 'Укажите категорию.'],
    ]) {
      if (!field(name)) {
        reportFieldError(form, name, message)
        return
      }
    }

    const quantity = field('quantity') ? Number(field('quantity')) : null
    const condition =
      Object.keys(equipmentConditions).find(
        (key): key is InventoryItem['condition'] => key === field('condition'),
      ) ?? 'operational'
    const owner =
      Object.keys(equipmentOwners).find(
        (key): key is InventoryItem['owner'] => key === field('owner'),
      ) ?? 'lab'
    const bookingTask =
      Object.keys(bookingTasks).find(
        (key): key is InventoryItem['bookingTask'] => key === field('bookingTask'),
      ) ?? 'any'

    const nextStatus = status === 'available' && condition !== 'operational' ? 'closed' : status
    setStatus(nextStatus)
    onSave(
      {
        ...item,
        id,
        name: field('name'),
        model: field('model'),
        category: field('category'),
        ports: field('ports'),
        storageId: field('storageId'),
        quantity,
        condition,
        owner,
        bookingTask,
        compatibleItemId: field('compatibleItemId'),
        status: nextStatus,
        image: photo.status === 'ready' ? photo.url : item?.image,
      },
      item?.id,
    )
  }

  return (
    <form
      className="admin-equipment-form"
      method="post"
      onSubmit={save}
      onInput={(event) => clearFieldError(event.target)}
    >
      <div className="admin-panel admin-card-fields">
        <h2>{item ? 'Данные карточки' : 'Основное'}</h2>
        <label className="admin-field-wide">
          Название
          <input
            name="name"
            required
            maxLength={120}
            placeholder={item ? undefined : 'Например, проектор Epson EB-X24'}
            defaultValue={item?.name}
          />
        </label>
        {!item && (
          <label>
            Инвентарный номер
            <input
              name="id"
              required
              maxLength={24}
            />
          </label>
        )}
        <label>
          Категория
          {item ? (
            <input
              name="category"
              required
              list="inventory-categories"
              maxLength={80}
              defaultValue={item.category}
            />
          ) : (
            <AdminSelect
              name="category"
              required
              defaultValue=""
            >
              <option
                value=""
                disabled
              >
                Выберите категорию
              </option>
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </AdminSelect>
          )}
        </label>
        <label>
          Количество
          <input
            name="quantity"
            type="number"
            min="1"
            max="9999"
            step="1"
            required={status === 'available'}
            defaultValue={item ? (item.quantity ?? '') : 1}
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
        <label className="admin-field-wide">
          Характеристики и разъёмы
          <textarea
            name="ports"
            rows={3}
            maxLength={500}
            placeholder={item ? undefined : 'Например, HDMI, VGA и пульт в комплекте'}
            defaultValue={item?.ports}
          />
        </label>
        <label className="admin-field-wide">
          Место хранения
          <AdminSelect
            name="storageId"
            required
            defaultValue={item?.storageId ?? ''}
          >
            <option
              value=""
              disabled
            >
              Выберите место
            </option>
            {locations.map((location) => (
              <option
                key={location.id}
                value={location.id}
              >
                {formatStorage(location)}
              </option>
            ))}
          </AdminSelect>
        </label>
        <label>
          Состояние
          <AdminSelect
            name="condition"
            defaultValue={item?.condition ?? 'operational'}
          >
            {Object.entries(equipmentConditions).map(([value, label]) => (
              <option
                key={value}
                value={value}
              >
                {label}
              </option>
            ))}
          </AdminSelect>
        </label>
        <label>
          Владелец
          <AdminSelect
            name="owner"
            required
            defaultValue={item?.owner ?? ''}
          >
            <option
              value=""
              disabled
            >
              Выберите владельца
            </option>
            {Object.entries(equipmentOwners).map(([value, label]) => (
              <option
                key={value}
                value={value}
              >
                {label}
              </option>
            ))}
          </AdminSelect>
        </label>
        <label className="admin-field-wide">
          Статус в каталоге
          <AdminSelect
            name="status"
            value={status}
            onChange={(event) => {
              const selected = statuses.find((value) => value === event.target.value)
              if (selected) {
                setStatus(selected)
              }
            }}
          >
            {statuses.map((value) => (
              <option
                key={value}
                value={value}
              >
                {inventoryStatuses[value]}
              </option>
            ))}
          </AdminSelect>
        </label>
        {item && (
          <datalist id="inventory-categories">
            {categories.map((category) => (
              <option
                key={category}
                value={category}
              />
            ))}
          </datalist>
        )}
        <div className="admin-form-actions">
          <button
            type="submit"
            className="admin-primary"
            disabled={photo.status === 'loading'}
          >
            <Icon name={item ? 'check' : 'plus'} />
            {item ? 'Сохранить' : 'Добавить в каталог'}
          </button>
          <a
            className="admin-secondary"
            href="#/admin/catalog"
          >
            Отмена
          </a>
        </div>
      </div>

      {item ? (
        <div className="admin-booking-aside">
          <section
            className="admin-panel admin-booking-panel"
            aria-labelledby="equipment-booking"
          >
            <h2 id="equipment-booking">Бронирование</h2>
            <label>
              Ограничение по задаче
              <AdminSelect
                name="bookingTask"
                defaultValue={item.bookingTask}
              >
                {Object.entries(bookingTasks).map(([value, label]) => (
                  <option
                    key={value}
                    value={value}
                  >
                    {label}
                  </option>
                ))}
              </AdminSelect>
            </label>
            <label>
              Совместимое оборудование
              <AdminSelect
                name="compatibleItemId"
                defaultValue={item.compatibleItemId}
              >
                <option value="">Не выбрано</option>
                {compatibleItems.map((entry) => (
                  <option
                    key={entry.id}
                    value={entry.id}
                  >
                    {entry.name}, инв. № {entry.id}
                  </option>
                ))}
              </AdminSelect>
            </label>
            {item.bookingClosureReason && (
              <div className="admin-closure-reason">
                <strong>Причина закрытия</strong>
                <p>{item.bookingClosureReason}</p>
              </div>
            )}
            {canCloseBooking(item) && (
              <a
                className="admin-secondary"
                href={`#/admin/catalog/${encodeURIComponent(item.id)}/close-booking`}
              >
                Закрыть для брони
              </a>
            )}
            {canReopenBooking(item) && (
              <button
                type="button"
                className="admin-secondary"
                onClick={() => onReopenBooking?.(item)}
              >
                Открыть для брони
              </button>
            )}
            {isBookingClosed(item) && item.condition !== 'operational' && (
              <p className="admin-form-help">Сохраните рабочее состояние, чтобы открыть бронь.</p>
            )}
            <BookingHistory
              equipmentId={item.id}
              requests={requests}
            />
          </section>
          {item.image && (
            <img
              className="admin-equipment-preview"
              src={item.image}
              alt={item.name}
            />
          )}
        </div>
      ) : (
        <EquipmentPhoto
          photo={photo}
          onChange={setPhoto}
        />
      )}
    </form>
  )
}
