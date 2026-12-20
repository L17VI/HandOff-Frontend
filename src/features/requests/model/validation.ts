import { isRangeAvailable, type Equipment } from '../../equipment'
import type { RequestDraftData, RequestErrors } from './draft'

export function validateRequest(draft: RequestDraftData, catalog: Equipment[]): RequestErrors {
  const errors: RequestErrors = {}
  const validDate = (date: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(`${date}T12:00:00Z`))
  if (!validDate(draft.range.start)) {
    errors.start = 'Выберите дату получения.'
  }
  if (!validDate(draft.range.end)) {
    errors.end = 'Выберите дату возврата.'
  }
  if (!errors.start && !errors.end && draft.range.end < draft.range.start) {
    errors.end = 'Возврат не может быть раньше получения.'
  }
  if (!draft.location.trim() || !draft.comment.trim()) {
    errors.equipment = 'Укажите место использования и цель бронирования.'
  }
  if (!draft.equipmentIds.length) {
    errors.equipment = 'Добавьте оборудование из каталога.'
  } else if (!errors.start && !errors.end) {
    const unavailable = draft.equipmentIds.some((id) => {
      const item = catalog.find((equipment) => equipment.id === id)
      const amount = draft.quantities?.[id] ?? 1
      return (
        !item ||
        !isRangeAvailable(item, draft.range) ||
        !Number.isSafeInteger(amount) ||
        amount < 1 ||
        amount > item.count
      )
    })
    if (unavailable) {
      errors.equipment = 'Проверьте количество экземпляров и доступность на выбранные даты.'
    }
  }
  return errors
}
