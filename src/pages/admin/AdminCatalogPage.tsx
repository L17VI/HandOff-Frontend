import { useState } from 'react'
import { Icon } from '../../shared/ui/Icon'
import {
  filterInventory,
  getInventoryStatus,
  getInventoryCategories,
  inventoryStatuses,
  type InventoryFilters,
  type InventoryGroup,
} from '../../features/equipment/model/inventory'
import { formatStorage } from '../../features/storage/storage'
import type { EquipmentEditorProps } from './EquipmentEditor'
import { AdminHeading } from './ui/AdminHeading'
import { AdminTable } from './ui/AdminTable'
import { AdminSelect } from './ui/AdminSelect'

const groups: { value: InventoryGroup; label: string }[] = [
  { value: 'current', label: 'Все позиции' },
  { value: 'closed', label: 'Закрытые' },
  { value: 'archived', label: 'Архив' },
]

const emptyFilters: InventoryFilters = {
  group: 'current',
  query: '',
  category: '',
  storageId: '',
  status: '',
}

export function AdminCatalogPage({
  inventory,
  locations,
}: Pick<EquipmentEditorProps, 'inventory' | 'locations'>) {
  const [filters, setFilters] = useState(emptyFilters)
  const items = filterInventory(inventory, filters)
  const needsCount = items.filter((item) => item.quantity === null && item.status === 'draft')
  const hasFilters = Boolean(
    filters.query || filters.category || filters.storageId || filters.status,
  )

  function setFilter(field: 'query' | 'category' | 'storageId' | 'status', value: string) {
    setFilters((current) => ({ ...current, [field]: value }))
  }

  return (
    <>
      <AdminHeading
        title="Каталог"
        description="Оборудование, места хранения и доступность для брони."
      >
        <a
          className="admin-primary"
          href="#/admin/equipment/new"
        >
          <Icon name="plus" />
          Добавить оборудование
        </a>
      </AdminHeading>

      <fieldset className="admin-catalog-groups">
        <legend className="sr-only">Раздел каталога</legend>
        {groups.map(({ value, label }) => (
          <label key={value}>
            <input
              type="radio"
              name="inventory-group"
              value={value}
              checked={filters.group === value}
              onChange={() => setFilters((current) => ({ ...current, group: value, status: '' }))}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      <search
        className="admin-filters"
        aria-label="Поиск и фильтры каталога"
      >
        <label className="admin-search">
          <span className="sr-only">Название, модель или инвентарный номер</span>
          <Icon name="search" />
          <input
            type="search"
            name="query"
            placeholder="Название, модель или инвентарный номер"
            value={filters.query}
            onChange={(event) => setFilter('query', event.target.value)}
          />
        </label>
        <label>
          <span className="sr-only">Категория</span>
          <AdminSelect
            name="category"
            value={filters.category}
            onChange={(event) => setFilter('category', event.target.value)}
          >
            <option value="">Все категории</option>
            {getInventoryCategories(inventory).map((category) => (
              <option key={category}>{category}</option>
            ))}
          </AdminSelect>
        </label>
        <label>
          <span className="sr-only">Место хранения</span>
          <AdminSelect
            name="storage"
            value={filters.storageId}
            onChange={(event) => setFilter('storageId', event.target.value)}
          >
            <option value="">Все места</option>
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
        {filters.group === 'current' && (
          <label>
            <span className="sr-only">Статус</span>
            <AdminSelect
              name="status"
              value={filters.status}
              onChange={(event) => setFilter('status', event.target.value)}
            >
              <option value="">Все статусы</option>
              {Object.entries(inventoryStatuses)
                .filter(([status]) => status !== 'archived')
                .map(([status, label]) => (
                  <option
                    key={status}
                    value={status}
                  >
                    {label}
                  </option>
                ))}
            </AdminSelect>
          </label>
        )}
      </search>

      <p
        className="sr-only"
        role="status"
      >
        Найдено позиций: {items.length}
      </p>
      {items.length > 0 ? (
        <AdminTable
          label="Каталог оборудования"
          headings={['Оборудование', 'Категория', 'Место хранения', 'Количество', 'Статус']}
        >
          {items.map((item) => {
            const location = locations.find((entry) => entry.id === item.storageId)
            const status = getInventoryStatus(item)
            const cardHref = `#/admin/catalog/${encodeURIComponent(item.id)}`

            return (
              <tr
                role="row"
                key={item.id}
              >
                <th
                  scope="row"
                  role="rowheader"
                >
                  <div className="admin-equipment">
                    {item.image && (
                      <img
                        src={item.image}
                        alt=""
                        width="48"
                        height="36"
                      />
                    )}
                    <div>
                      <a
                        className="admin-item-link"
                        href={cardHref}
                      >
                        <strong>{item.name}</strong>
                      </a>
                      <small>Инв. № {item.id}</small>
                    </div>
                  </div>
                </th>
                <td
                  role="cell"
                  data-label="Категория"
                >
                  {item.category}
                </td>
                <td
                  role="cell"
                  data-label="Место хранения"
                >
                  {location ? formatStorage(location) : 'Не указано'}
                </td>
                <td
                  role="cell"
                  data-label="Количество"
                >
                  {item.quantity === null ? 'Уточнить' : `${item.quantity} шт.`}
                </td>
                <td
                  role="cell"
                  data-label="Статус"
                >
                  <span
                    className="admin-badge"
                    data-status={status}
                  >
                    {inventoryStatuses[status]}
                  </span>
                </td>
                <td role="cell">
                  <a
                    className="admin-row-action admin-card-link"
                    href={cardHref}
                    aria-label={`Изменить оборудование № ${item.id}`}
                  >
                    Изменить
                  </a>
                </td>
              </tr>
            )
          })}
        </AdminTable>
      ) : (
        <div className="admin-empty">
          <p>
            {hasFilters
              ? 'По этим фильтрам ничего не найдено.'
              : 'В этом разделе пока нет оборудования.'}
          </p>
          {hasFilters && (
            <button
              className="admin-row-action"
              type="button"
              onClick={() => setFilters({ ...emptyFilters, group: filters.group })}
            >
              Сбросить фильтры
            </button>
          )}
        </div>
      )}
      {needsCount.length > 0 && (
        <p className="admin-footnote">
          Сверьте количество с инвентарём {needsCount.length === 1 ? 'для позиции' : 'для позиций'}{' '}
          {needsCount.map((item) => `№ ${item.id}`).join(', ')}.
        </p>
      )}
    </>
  )
}
