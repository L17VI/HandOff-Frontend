import { formatStorage, type StorageLocation } from '../../storage/storage'
import { equipmentMocks, type Equipment } from './equipment'
import {
  equipmentConditions,
  equipmentOwners,
  isBookingClosed,
  type InventoryItem,
} from './inventory'

export function getStudentEquipment(inventory: InventoryItem[], locations: StorageLocation[]) {
  return equipmentMocks.map<Equipment>((equipment) => {
    const item = inventory.find((entry) => entry.id === equipment.id)
    if (!item) {
      return equipment
    }

    const place = locations.find((location) => location.id === item.storageId)
    const closed = isBookingClosed(item) || item.status === 'archived' || item.status === 'draft'

    return {
      ...equipment,
      location: place ? formatStorage(place) : equipment.location,
      sector: place?.sector ?? equipment.sector,
      conditionLabel: equipmentConditions[item.condition],
      ownerLabel: equipmentOwners[item.owner],
      status: closed ? 'closed' : equipment.status === 'closed' ? 'available' : equipment.status,
    }
  })
}
