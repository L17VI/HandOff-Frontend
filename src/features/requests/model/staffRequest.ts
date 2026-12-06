import { addDays } from '../../equipment/model/availability'
import { formatPeriod, type DateRange } from '../../equipment'
import { eventMocks, type LabEvent } from '../../events'
import { isBookingClosed, type InventoryItem } from '../../equipment/model/inventory'
import { blocksBookingAfterReturn } from './staffReturn'
import type { RequestHistoryEntry, StudentRequest } from './draft'

export interface StaffRequest extends StudentRequest {
  requester: string
  task: 'exhibition' | 'defense' | 'test' | 'other'
  overdue?: boolean
  note?: string
}

export const staffTaskLabels: Record<StaffRequest['task'], string> = {
  exhibition: 'Выставка',
  defense: 'Защита',
  test: 'Тест',
  other: 'Другая задача',
}

export type StaffDecision =
  | { type: 'approve' | 'approve_extension' }
  | { type: 'cancel'; reason: string }
  | { type: 'reject_extension'; reason: string }
  | { type: 'reject'; reason: string }

export function toStaffRequest(request: StudentRequest, requester: string): StaffRequest {
  const task =
    request.eventId === 'light' || request.eventId === 'exhibition'
      ? 'exhibition'
      : request.eventId === 'defence'
        ? 'defense'
        : 'other'
  return { ...request, requester, task }
}

export function staffEventName(request: StaffRequest, events: LabEvent[] = eventMocks) {
  return (
    events.find((event) => event.id === request.eventId)?.name ??
    (
      { projection: 'Тест проекции', workshop: 'Воркшоп', review: 'Предзащита' } as Record<
        string,
        string
      >
    )[request.eventId] ??
    'Без мероприятия'
  )
}

export function staffEquipmentNames(request: StaffRequest, inventory: InventoryItem[]) {
  return request.equipmentIds
    .map((id) => inventory.find((item) => item.id === id)?.name ?? `Инв. № ${id}`)
    .join(', ')
}

export function rangesOverlap(first: DateRange, second: DateRange) {
  return first.start <= second.end && second.start <= first.end
}

function sharesEquipment(first: StaffRequest, second: StaffRequest) {
  return first.equipmentIds.some((id) => second.equipmentIds.includes(id))
}

export function getPendingConflicts(request: StaffRequest, requests: StaffRequest[]) {
  if (request.status !== 'pending') {
    return []
  }
  return requests.filter(
    (other) =>
      other.status === 'pending' &&
      other.id !== request.id &&
      sharesEquipment(request, other) &&
      rangesOverlap(request.range, other.range),
  )
}

export function isReserved(request: StaffRequest) {
  return (
    request.status === 'approved' ||
    request.status === 'issued' ||
    request.status === 'return_pending'
  )
}

export function countsAsEventBooking(request: StaffRequest) {
  return isReserved(request) || request.status === 'returned' || request.status === 'dispute'
}

export function getDecisionError(
  request: StaffRequest,
  requests: StaffRequest[],
  inventory: InventoryItem[],
  decision: StaffDecision,
) {
  switch (decision.type) {
    case 'cancel':
      if (!decision.reason.trim() || decision.reason.trim().length > 500) {
        return 'Укажите причину отмены, не больше 500 символов.'
      }
      break
    case 'reject':
      if (!decision.reason.trim() || decision.reason.trim().length > 500) {
        return 'Укажите причину отказа, не больше 500 символов.'
      }
      break
    case 'approve':
      if (request.status !== 'pending') {
        return 'Эта заявка уже рассмотрена.'
      }
      break
    case 'approve_extension':
    case 'reject_extension':
      if (request.status !== 'issued' || !request.extension) {
        return 'Запрос на продление уже рассмотрен.'
      }
      break
  }

  if (decision.type === 'reject' || decision.type === 'cancel') {
    return request.status === 'pending' || request.status === 'approved'
      ? undefined
      : 'Заявку можно отменить или отклонить только до выдачи.'
  }

  if (decision.type === 'reject_extension') {
    const reason = decision.reason.trim()
    return !reason || reason.length > 500
      ? 'Укажите причину отказа, не больше 500 символов.'
      : undefined
  }
  if (
    decision.type === 'approve_extension' &&
    request.extension &&
    request.extension.requestedEnd <= request.range.end
  ) {
    return 'Новая дата возврата должна быть позже текущего срока.'
  }

  if (
    request.equipmentIds.some((id) => requests.some((entry) => blocksBookingAfterReturn(entry, id)))
  ) {
    return 'Часть комплекта недоступна, пока сотрудник проверяет возврат.'
  }

  const items = request.equipmentIds.map((id) => inventory.find((item) => item.id === id))
  if (
    items.some(
      (item) =>
        !item || isBookingClosed(item) || item.status === 'archived' || item.status === 'draft',
    )
  ) {
    return 'Часть комплекта закрыта для брони.'
  }
  if (request.ownerApproval !== 'confirmed' && items.some((item) => item?.owner !== 'lab')) {
    return 'Сначала нужно согласие владельца. Его может отметить администратор в разделе «Доступ и хранение».'
  }
  if (
    items.some((item) => item && item.bookingTask !== 'any' && item.bookingTask !== request.task)
  ) {
    return 'Оборудование нельзя бронировать для этой задачи.'
  }
  const range =
    decision.type === 'approve_extension' && request.extension
      ? { start: addDays(request.range.end, 1), end: request.extension.requestedEnd }
      : request.range
  if (
    requests.some(
      (other) =>
        other.id !== request.id &&
        isReserved(other) &&
        sharesEquipment(request, other) &&
        rangesOverlap(other.range, range),
    )
  ) {
    return 'На эти даты уже есть подтверждённая бронь для части комплекта.'
  }

  return undefined
}

export function decideStaffRequest(
  requests: StaffRequest[],
  inventory: InventoryItem[],
  id: string,
  decision: StaffDecision,
  at: string,
) {
  const request = requests.find((entry) => entry.id === id)
  if (!request) {
    return { error: 'Заявка не найдена.' }
  }
  const error = getDecisionError(request, requests, inventory, decision)
  if (error) {
    return { error }
  }
  const conflicts = decision.type === 'approve' ? getPendingConflicts(request, requests) : []
  const withHistory = (
    entry: StaffRequest,
    changes: Partial<StaffRequest>,
    kind: RequestHistoryEntry['kind'],
    note?: string,
  ) => ({ ...entry, ...changes, history: [{ kind, at, note }, ...entry.history] })

  return {
    requests: requests.map((entry) => {
      if (conflicts.some((conflict) => conflict.id === entry.id)) {
        const reason = 'На пересекающиеся даты одобрили другую заявку на это оборудование.'
        return withHistory(
          entry,
          { status: 'rejected', rejectionReason: reason },
          'rejected',
          reason,
        )
      }
      if (entry.id !== id) {
        return entry
      }
      switch (decision.type) {
        case 'approve':
          return withHistory(entry, { status: 'approved' }, 'approved')
        case 'cancel':
          return withHistory(
            entry,
            { status: 'cancelled' },
            'staff_cancelled',
            decision.reason.trim(),
          )
        case 'reject': {
          const reason = decision.reason.trim()
          return withHistory(
            entry,
            { status: 'rejected', rejectionReason: reason },
            'rejected',
            reason,
          )
        }
        case 'approve_extension': {
          const range = { ...entry.range, end: entry.extension?.requestedEnd ?? entry.range.end }
          return withHistory(
            entry,
            { range, extension: undefined, overdue: false },
            'extension_approved',
            formatPeriod(range),
          )
        }
        case 'reject_extension':
          return withHistory(
            entry,
            { extension: undefined },
            'extension_rejected',
            decision.reason.trim(),
          )
      }
    }),
  }
}
