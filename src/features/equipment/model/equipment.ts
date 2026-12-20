export type Category = string
export type EquipmentStatus = 'available' | 'busy' | 'closed'
export interface Equipment {
  id: string
  name: string
  description: string
  category: Category
  location: string
  sectors: string[]
  specs: string[][]
  count: number
  recommendations: {
    id: string
    modelId: string
    note: string
    mandatory: boolean
    quantity: string
  }[]
  tasks: { id: string; name: string }[]
  status: EquipmentStatus
  image: string
}
export const statusLabels: Record<EquipmentStatus, string> = {
  available: 'Свободно',
  busy: 'Занято',
  closed: 'Закрыто для брони',
}

export function filterEquipment(
  items: Equipment[],
  query: string,
  category: Category,
  sector: string,
  sort: string,
) {
  const search = query.trim().toLocaleLowerCase('ru')
  const statusOrder = { available: 0, busy: 1, closed: 2 }
  return items
    .filter(
      (item) =>
        (category === 'Все' || item.category === category) &&
        (!sector || item.sectors.includes(sector)) &&
        `${item.name} ${item.description} ${item.tasks.map((task) => task.name).join(' ')} ${item.id}`
          .toLocaleLowerCase('ru')
          .includes(search),
    )
    .sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name, 'ru')
        : statusOrder[a.status] - statusOrder[b.status],
    )
}
