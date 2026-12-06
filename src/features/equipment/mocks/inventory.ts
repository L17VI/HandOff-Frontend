import { equipmentMocks } from '../model/equipment'
import type { InventoryItem, InventoryStatus } from '../model/inventory'

const details: Record<string, { model: string; quantity: number; status: InventoryStatus }> = {
  '035': { model: 'EB-X24', quantity: 1, status: 'available' },
  '028': { model: 'HDMI', quantity: 2, status: 'inspection' },
  '034': { model: 'C3E', quantity: 1, status: 'issued' },
  '074': { model: 'L1950', quantity: 1, status: 'closed' },
}

export const inventoryMocks: InventoryItem[] = equipmentMocks.map((item) => ({
  id: item.id,
  name: item.name,
  category: item.category,
  storage: item.location,
  image: item.image,
  ...(details[item.id] ?? { model: '', quantity: 1, status: 'draft' }),
}))

const cable = inventoryMocks.find((item) => item.id === '028')
if (cable) {
  inventoryMocks.push({
    ...cable,
    id: '025',
    storage: 'Сектор Б, коробка 08',
    quantity: null,
    status: 'draft',
  })
}
