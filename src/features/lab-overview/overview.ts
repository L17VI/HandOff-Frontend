import type { StaffRequest } from '../requests'
export function getPendingConflicts(request: StaffRequest, requests: StaffRequest[]) {
  if (request.status !== 'pending') {
    return []
  }
  return requests.filter(
    (other) =>
      other.id !== request.id &&
      other.status === 'pending' &&
      other.range.start <= request.range.end &&
      other.range.end >= request.range.start &&
      other.equipmentIds.some((id) => request.equipmentIds.includes(id)),
  )
}
export type LabMetric = 'pending' | 'issued' | 'overdue' | 'dispute'
export type OverviewRequest = StaffRequest

export const attentionLabels = {
  dispute: 'Спор',
  overdue: 'Просрочено',
  overlap: 'Пересечение дат',
} as const

export function getOverviewAttention(request: StaffRequest, requests: StaffRequest[]) {
  if (request.status === 'dispute') {
    return 'dispute'
  }
  if (request.status === 'overdue') {
    return 'overdue'
  }
  const conflict = getPendingConflicts(request, requests)[0]
  if (conflict && request.id < conflict.id) {
    return 'overlap'
  }
}

export function getOverviewEntries(metric: LabMetric, requests: StaffRequest[]) {
  return requests.filter(
    (request) => request.status === metric || (metric === 'issued' && request.status === 'overdue'),
  )
}
