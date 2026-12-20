import { api } from '../../../shared/api/client'
import { id, list, record, str, flag } from '../../../shared/api/decode'
import type { Equipment } from '../model/equipment'
import type { DateRange } from '../model/availability'

export async function loadEquipment(range?: DateRange) {
  const query = range
    ? '?' + new URLSearchParams({ startDate: range.start, endDate: range.end })
    : ''
  return list(await api('/equipment-models' + query)).map((row): Equipment => {
    const sectors = listStrings(row.storageSectors)
    const count = row.availableUnitsCount
    if (typeof count !== 'number') {
      throw new Error('Не удалось определить остаток оборудования.')
    }
    const specs = Object.entries(record(row.specs ?? {}))
      .filter(([, value]) => value !== null && (typeof value !== 'object' || Array.isArray(value)))
      .map(([key, value]) => [
        specLabels[key] ?? key.replaceAll('_', ' '),
        Array.isArray(value) ? value.join(', ') : String(value),
      ])
    return {
      id: id(row.id),
      name: str(row.name),
      category: str(record(row.category).name),
      image: str(row.photoUrl ?? '') || placeholder,
      description:
        specs.map(([key, value]) => key + ': ' + value).join(', ') ||
        [row.brand, row.model].filter(Boolean).join(' '),
      location: sectors.join(', ') || 'Место не указано',
      sectors,
      specs,
      count,
      status: !flag(row.bookable) ? 'closed' : count > 0 ? 'available' : 'busy',
      recommendations: list(row.recommendations ?? []).map((entry) => ({
        id: id(entry.id),
        modelId: id(entry.recommendedModelId),
        quantity: id(entry.recommendedQuantity),
        mandatory: flag(entry.isMandatoryHint),
        note: str(entry.note ?? ''),
      })),
      tasks: list(row.allowedTaskTypes).map((task) => ({ id: id(task.id), name: str(task.name) })),
    }
  })
}
const specLabels: Record<string, string> = {
  ports: 'Разъёмы',
  brightness_lumens: 'Яркость, лм',
  warnings: 'Ограничения',
  bugs: 'Особенности',
  length_meters: 'Длина, м',
  connector_from: 'Вход',
  connector_to: 'Выход',
  dimensions_cm: 'Размеры, см',
  material: 'Материал',
  notes: 'Примечания',
}
export const placeholder =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100"><path d="M50 32 80 17 110 32V68L80 83 50 68ZM50 32 80 47 110 32M80 47V83M65 25 95 40" fill="none" stroke="#8591a5" stroke-width="3"/></svg>',
  )
function listStrings(value: unknown) {
  if (!Array.isArray(value)) {
    throw new Error('Не удалось прочитать места хранения.')
  }
  return value.map(str)
}
