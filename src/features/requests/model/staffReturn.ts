import type { ReturnIssue, ReturnItemState, StudentRequest } from './draft'

export const returnIssues: Record<ReturnIssue, string> = {
  incomplete: 'Вернули неполный комплект',
  damage: 'Оборудование повреждено',
  other: 'Другое расхождение',
}

export const returnItemStates: Record<ReturnItemState, string> = {
  unchecked: 'Не проверено',
  present: 'На месте',
  missing: 'Не найдено',
  damaged: 'Повреждено',
}

export function needsReturnReview(request: StudentRequest) {
  return request.status === 'return_pending' || request.status === 'dispute'
}

export function blocksBookingAfterReturn(request: StudentRequest, id: string) {
  return (
    request.status === 'dispute' &&
    Boolean(request.returnInspection) &&
    request.equipmentIds.includes(id) &&
    request.returnInspection?.items[id] !== 'present'
  )
}

export function initialReturnItemState(request: StudentRequest, id: string): ReturnItemState {
  return (
    request.returnInspection?.items[id] ?? (request.status === 'returned' ? 'present' : 'unchecked')
  )
}

export function reviewReturn<T extends StudentRequest>(
  request: T,
  items: Record<string, ReturnItemState>,
  decision: { type: 'confirm' } | { type: 'dispute'; issue: ReturnIssue; comment: string },
  at: string,
): { request: T } | { error: string } {
  if (!needsReturnReview(request)) {
    return { error: 'Этот возврат уже закрыт или ещё не отмечен.' }
  }

  const states = request.equipmentIds.map((id) => items[id])
  if (
    !states.length ||
    states.some((state) => state !== 'present' && state !== 'missing' && state !== 'damaged')
  ) {
    return { error: 'Проверьте каждую позицию комплекта.' }
  }

  if (decision.type === 'confirm') {
    if (states.some((state) => state !== 'present')) {
      return { error: 'Подтвердить возврат можно, когда весь комплект на месте и исправен.' }
    }
    return {
      request: {
        ...request,
        status: 'returned',
        history: [{ kind: 'returned', at }, ...request.history],
      },
    }
  }

  const comment = decision.comment.trim()
  if (!comment || comment.length > 1000) {
    return { error: 'Опишите расхождение в комментарии до 1000 символов.' }
  }
  if (
    (decision.issue === 'incomplete' && !states.includes('missing')) ||
    (decision.issue === 'damage' && !states.includes('damaged'))
  ) {
    return { error: 'Отметьте отсутствующую или повреждённую позицию в списке.' }
  }
  return {
    request: {
      ...request,
      status: 'dispute',
      returnInspection: { items, issue: decision.issue, comment },
      history: [
        { kind: 'return_disputed', at, note: `${returnIssues[decision.issue]}. ${comment}` },
        ...request.history,
      ],
    },
  }
}
