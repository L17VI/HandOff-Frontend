import { requestMocks } from '../requests/mocks/requests'
import {
  getPendingConflicts,
  toStaffRequest,
  type StaffRequest,
} from '../requests/model/staffRequest'
import { currentUserMock } from '../users'

export type LabMetric = 'pending' | 'issued' | 'overdue' | 'dispute'
export type OverviewRequest = StaffRequest

export const staffOnlyRequests: StaffRequest[] = [
  {
    id: '043',
    equipmentIds: ['035'],
    requester: 'Илья Петров',
    status: 'pending',
    task: 'test',
    range: { start: '2026-11-19', end: '2026-11-20' },
    eventId: 'projection',
    location: 'Внутри корпуса',
    comment: 'Нужно проверить проекцию перед показом.',
    history: [{ kind: 'submitted', at: '2026-11-15T10:14:00+10:00' }],
  },
  {
    id: '047',
    equipmentIds: ['034'],
    requester: 'Мария Иванова',
    status: 'pending',
    task: 'other',
    range: { start: '2026-11-24', end: '2026-11-24' },
    eventId: 'workshop',
    location: 'Лаборатория',
    comment: 'Для воркшопа по видеомонтажу.',
    history: [{ kind: 'submitted', at: '2026-11-16T11:00:00+10:00' }],
  },
  {
    id: '049',
    equipmentIds: ['034'],
    requester: 'Даша Белова',
    status: 'issued',
    task: 'defense',
    range: { start: '2026-11-17', end: '2026-11-18' },
    eventId: 'review',
    location: 'Внутри корпуса',
    comment: '',
    overdue: true,
    ownerApproval: 'confirmed',
    extension: { requestedEnd: '2026-11-20', reason: 'Нужно закончить репетицию.' },
    history: [
      { kind: 'extension_requested', at: '2026-11-18T16:30:00+10:00' },
      { kind: 'received', at: '2026-11-17T10:00:00+10:00' },
    ],
  },
  {
    id: '048',
    equipmentIds: ['028'],
    requester: 'Елена Ким',
    status: 'dispute',
    task: 'other',
    range: { start: '2026-11-21', end: '2026-11-22' },
    eventId: 'workshop',
    location: '',
    comment: '',
    note: 'Не вернули весь комплект',
    history: [{ kind: 'return_marked', at: '2026-11-22T13:00:00+10:00' }],
  },
  {
    id: '050',
    equipmentIds: ['028'],
    requester: 'Елена Ким',
    status: 'issued',
    task: 'other',
    range: { start: '2026-11-23', end: '2026-11-24' },
    eventId: 'workshop',
    location: '',
    comment: '',
    history: [{ kind: 'received', at: '2026-11-23T09:00:00+10:00' }],
  },
  {
    id: '051',
    equipmentIds: ['035'],
    requester: 'Мария Иванова',
    status: 'issued',
    task: 'other',
    range: { start: '2026-11-27', end: '2026-11-28' },
    eventId: 'workshop',
    location: '',
    comment: '',
    history: [{ kind: 'received', at: '2026-11-27T09:00:00+10:00' }],
  },
]

export const overviewRequests = [
  ...requestMocks.map((request) => toStaffRequest(request, currentUserMock.name)),
  ...staffOnlyRequests,
]

export const attentionLabels = {
  dispute: 'Спор',
  overdue: 'Просрочено',
  overlap: 'Пересечение дат',
} as const

export function getOverviewAttention(request: StaffRequest, requests: StaffRequest[]) {
  if (request.status === 'dispute') {
    return 'dispute'
  }
  if (request.status === 'issued' && request.overdue) {
    return 'overdue'
  }
  const conflict = getPendingConflicts(request, requests)[0]
  if (conflict && request.id < conflict.id) {
    return 'overlap'
  }
}

export function getOverviewEntries(metric: LabMetric, requests: StaffRequest[] = overviewRequests) {
  return requests.filter((request) =>
    metric === 'overdue'
      ? request.status === 'issued' && request.overdue
      : request.status === metric,
  )
}
