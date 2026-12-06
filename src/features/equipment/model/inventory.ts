export const inventoryStatuses = {
  available: 'На месте',
  inspection: 'Проверить возврат',
  issued: 'На руках',
  closed: 'Закрыто',
  draft: 'Черновик',
  archived: 'В архиве',
} as const

export type InventoryStatus = keyof typeof inventoryStatuses

export const equipmentConditions = {
  operational: 'Рабочее',
  broken: 'Неисправное',
  maintenance: 'На обслуживании',
} as const

export const equipmentOwners = {
  lab: 'Личный фонд лаборатории',
  university: 'Университет',
  external: 'Внешний владелец',
} as const

export const bookingTasks = {
  any: 'Любая задача',
  exhibition: 'Выставка',
  defense: 'Защита',
  test: 'Тест',
} as const

export interface InventoryItem {
  id: string
  name: string
  model: string
  category: string
  storageId: string
  ports: string
  condition: keyof typeof equipmentConditions
  owner: keyof typeof equipmentOwners
  bookingTask: keyof typeof bookingTasks
  compatibleItemId: string
  quantity: number | null
  status: InventoryStatus
  image?: string
}

export type InventoryGroup = 'current' | 'closed' | 'archived'

export interface InventoryFilters {
  group: InventoryGroup
  query: string
  category: string
  storageId: string
  status: string
}

export function filterInventory(items: InventoryItem[], filters: InventoryFilters) {
  const query = filters.query.trim().toLocaleLowerCase('ru')

  return items.filter((item) => {
    const matchesGroup =
      filters.group === 'current' ? item.status !== 'archived' : item.status === filters.group
    const searchText = [item.name, item.model, item.id].join(' ').toLocaleLowerCase('ru')

    return (
      matchesGroup &&
      (!filters.category || item.category === filters.category) &&
      (!filters.storageId || item.storageId === filters.storageId) &&
      (!filters.status || item.status === filters.status) &&
      searchText.includes(query)
    )
  })
}

export function getInventoryCategories(items: InventoryItem[]) {
  return [...new Set(items.map((item) => item.category))].sort((a, b) => a.localeCompare(b, 'ru'))
}

export function getEditableInventoryStatuses(item: InventoryItem | undefined): InventoryStatus[] {
  if (item?.status === 'issued' || item?.status === 'inspection') {
    return [item.status]
  }

  return ['available', 'closed', 'draft', 'archived']
}
