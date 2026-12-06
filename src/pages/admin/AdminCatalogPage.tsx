import { useState } from 'react'
import { Icon } from '../../shared/ui/Icon'
import {
  filterInventory,
  getInventoryOptions,
  inventoryStatuses,
  type InventoryFilters,
  type InventoryItem,
  type InventoryGroup,
} from '../../features/equipment/model/inventory'
import { EquipmentEditor, type SaveInventoryItem } from './EquipmentEditor'

const groups: { value: InventoryGroup; label: string }[] = [
  { value: 'current', label: 'Все позиции' },
  { value: 'closed', label: 'Закрытые' },
  { value: 'archived', label: 'Архив' },
]

const emptyFilters: InventoryFilters = {
  group: 'current',
  query: '',
  category: '',
  storage: '',
  status: '',
}

interface CatalogProps {
  inventory: InventoryItem[]
  onSave: SaveInventoryItem
}

export function AdminCatalogPage({ inventory, onSave }: CatalogProps) {
  const [filters, setFilters] = useState(emptyFilters)
  const items = filterInventory(inventory, filters)
  const needsCount = items.filter((item) => item.quantity === null && item.status === 'draft')
  const hasFilters = Boolean(filters.query || filters.category || filters.storage || filters.status)

  function setFilter(field: 'query' | 'category' | 'storage' | 'status', value: string) {
    setFilters((current) => ({ ...current, [field]: value }))
  }

  return (
    <>
      <header className="admin-page-heading">
        <div>
          <h1>Каталог</h1>
          <p>Оборудование, места хранения и доступность для брони.</p>
        </div>
        <EquipmentEditor
          inventory={inventory}
          onSave={onSave}
        />
      </header>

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
        <label className="admin-select">
          <span className="sr-only">Категория</span>
          <select
            name="category"
            value={filters.category}
            onChange={(event) => setFilter('category', event.target.value)}
          >
            <option value="">Все категории</option>
            {getInventoryOptions(inventory, 'category').map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
          <Icon name="chevron" />
        </label>
        <label className="admin-select">
          <span className="sr-only">Место хранения</span>
          <select
            name="storage"
            value={filters.storage}
            onChange={(event) => setFilter('storage', event.target.value)}
          >
            <option value="">Все места</option>
            {getInventoryOptions(inventory, 'storage').map((storage) => (
              <option key={storage}>{storage}</option>
            ))}
          </select>
          <Icon name="chevron" />
        </label>
        {filters.group === 'current' && (
          <label className="admin-select">
            <span className="sr-only">Статус</span>
            <select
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
            </select>
            <Icon name="chevron" />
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
        <div className="admin-table-frame">
          <table
            role="table"
            className="admin-table"
            aria-label="Каталог оборудования"
          >
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col">Оборудование</th>
                <th scope="col">Категория</th>
                <th scope="col">Место хранения</th>
                <th scope="col">Количество</th>
                <th scope="col">Статус</th>
                <th scope="col">
                  <span className="sr-only">Действия</span>
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {items.map((item) => (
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
                        <strong>{item.name}</strong>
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
                    {item.storage}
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
                      data-status={item.status}
                    >
                      {inventoryStatuses[item.status]}
                    </span>
                  </td>
                  <td role="cell">
                    <EquipmentEditor
                      item={item}
                      inventory={inventory}
                      onSave={onSave}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
