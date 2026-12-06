import { equipmentMocks } from '../model/equipment'
import type { InventoryItem } from '../model/inventory'

const details: Record<
  string,
  Pick<InventoryItem, 'model' | 'quantity' | 'status' | 'storageId'>
> = {
  '035': { model: 'EB-X24', quantity: 1, status: 'available', storageId: 'lab-a-03' },
  '028': { model: 'HDMI', quantity: 2, status: 'inspection', storageId: 'lab-b-07' },
  '034': { model: 'C3E', quantity: 1, status: 'issued', storageId: 'lab-a-04' },
  '074': { model: 'L1950', quantity: 1, status: 'closed', storageId: 'lab-v-02' },
}

export const inventoryMocks: InventoryItem[] = equipmentMocks.map((item) => ({
  id: item.id,
  name: item.name,
  category: item.category,
  ports: item.description,
  image: item.image,
  condition: 'operational',
  owner: item.id === '034' ? 'external' : 'lab',
  bookingTask: 'any',
  compatibleItemId: item.category === 'Проекторы' ? '028' : '',
  ...(details[item.id] ?? { model: '', quantity: null, status: 'draft', storageId: 'offsite' }),
}))

const cable = inventoryMocks.find((item) => item.id === '028')
if (cable) {
  inventoryMocks.push({
    ...cable,
    id: '025',
    storageId: 'lab-b-08',
    quantity: null,
    status: 'draft',
  })
}
