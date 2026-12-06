import { equipmentMocks, isRangeAvailable, type Equipment } from '../../equipment'
import { eventMocks, type LabEvent } from '../../events'
import type { RequestDraftData, RequestErrors } from './draft'

export const defaultMaxBookingDays = 14

export function validateRequest(
  draft: RequestDraftData,
  maxBookingDays = defaultMaxBookingDays,
  equipment: Equipment[] = equipmentMocks,
  events: LabEvent[] = eventMocks,
): RequestErrors {
  const errors: RequestErrors = {}
  const validDate = (date: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(`${date}T12:00:00Z`))
  if (!validDate(draft.range.start)) {
    errors.start = 'Выберите дату получения.'
  }
  if (!validDate(draft.range.end)) {
    errors.end = 'Выберите дату возврата.'
  }
  if (!errors.start && !errors.end) {
    const start = Date.parse(`${draft.range.start}T00:00:00Z`)
    const end = Date.parse(`${draft.range.end}T00:00:00Z`)
    const days = (end - start) / 86_400_000 + 1
    if (end < start) {
      errors.end = 'Возврат не может быть раньше получения.'
    } else if (days > maxBookingDays) {
      errors.end = `Сократите срок брони до ${maxBookingDays} дн. или меньше.`
    }
  }
  if (!events.some((event) => event.id === draft.eventId)) {
    errors.eventId = 'Выберите мероприятие, для которого нужна техника.'
  }
  if (!draft.equipmentIds.length) {
    errors.equipment = 'Добавьте оборудование из каталога.'
  } else if (!errors.start && !errors.end) {
    const unavailable = draft.equipmentIds.some((id) => {
      const item = equipment.find((entry) => entry.id === id)
      return !item || !isRangeAvailable(item, draft.range)
    })
    if (unavailable) {
      errors.equipment =
        'Часть оборудования недоступна на эти даты. Измените период или уберите её из заявки.'
    }
  }
  return errors
}
