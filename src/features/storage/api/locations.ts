import { api } from '../../../shared/api/client'
import { id, list, str } from '../../../shared/api/decode'
import { field } from '../../../shared/api/form'

export const locationTypes: Record<string, string> = {
  AUDITORIUM: 'Аудитория',
  ADMIN_HOME: 'У администратора',
  EXTERNAL_VENUE: 'Внешняя площадка',
}
export function readLocation(row: Record<string, unknown>) {
  const building = str(row.building ?? ''),
    room = str(row.room),
    sector = str(row.sector ?? ''),
    box = str(row.boxNumber ?? '')
  return {
    id: id(row.id),
    type: str(row.locationType),
    building,
    room,
    sector,
    box,
    notes: str(row.notes ?? ''),
    name: [building, room, sector, box && 'Коробка ' + box].filter(Boolean).join(', '),
  }
}
export type Location = ReturnType<typeof readLocation>
export async function loadLocations() {
  return list(await api('/storage-locations')).map(readLocation)
}
export function saveLocation(form: FormData, item?: Location) {
  return api(item ? '/storage-locations/' + item.id : '/storage-locations', item ? 'PUT' : 'POST', {
    locationType: field(form, 'locationType'),
    building: field(form, 'building'),
    room: field(form, 'room'),
    sector: field(form, 'sector'),
    boxNumber: field(form, 'boxNumber'),
    notes: field(form, 'notes'),
  })
}
