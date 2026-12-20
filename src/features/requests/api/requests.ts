import { api } from '../../../shared/api/client'
import { date, flag, id, list, record, str, timestamp } from '../../../shared/api/decode'
import type { RequestAction, RequestDraftData, StudentRequest } from '../model/draft'

function readStatus(row: Record<string, unknown>): StudentRequest['status'] {
  switch (row.status) {
    case 'PENDING':
      return 'pending'
    case 'APPROVED':
      return 'approved'
    case 'ISSUED':
      return 'issued'
    case 'OVERDUE':
      return 'overdue'
    case 'DISPUTE':
      const issues = list(row.returnIssues)
      return issues.length && issues.every((issue) => flag(issue.isResolved))
        ? 'resolved'
        : 'dispute'
    case 'EXPIRED':
      return 'expired'
    case 'REJECTED':
      return 'rejected'
    case 'CANCELLED':
      return 'cancelled'
    case 'RETURNED':
      return flag(row.isReturnVerified) ? 'returned' : 'return_pending'
    default:
      throw new Error('Неизвестный статус заявки.')
  }
}

function storageAddress(value: unknown) {
  if (!value) {
    return ''
  }
  const place = record(value)
  return [
    ['building', 'Корпус'],
    ['room', 'ауд.'],
    ['sector', 'сектор'],
    ['boxNumber', 'ящик'],
  ]
    .flatMap(([key, label]) => (place[key] ? [label + ' ' + str(place[key])] : []))
    .join(', ')
}
export function readRequest(value: unknown): StudentRequest {
  const row = record(value)
  const items = list(row.items)
  const status = readStatus(row)
  const extensions = list(row.extensions)
  const pending = extensions.find((entry) => entry.status === 'PENDING')
  const history: StudentRequest['history'] = [{ kind: 'submitted', at: timestamp(row.createdAt) }]
  if (row.reviewedAt && status === 'rejected') {
    history.push({
      kind: 'rejected',
      at: timestamp(row.reviewedAt),
      note: str(row.rejectionReason ?? ''),
    })
  } else if (row.reviewedAt) {
    history.push({ kind: 'approved', at: timestamp(row.reviewedAt) })
  }
  if (row.actualIssuedAt) {
    history.push({ kind: 'received', at: timestamp(row.actualIssuedAt) })
  }
  if (row.actualReturnedAt) {
    history.push({ kind: 'return_marked', at: timestamp(row.actualReturnedAt) })
  }
  if (status === 'cancelled') {
    history.unshift({ kind: 'cancelled' })
  }
  if (status === 'returned') {
    history.unshift({ kind: 'returned' })
  }
  for (const entry of extensions) {
    history.push({
      kind: 'extension_requested',
      at: timestamp(entry.createdAt),
      note:
        'До ' + date(entry.newEndDate).split('-').reverse().join('.') + '. ' + str(entry.reason),
    })
    if (entry.reviewedAt && (entry.status === 'APPROVED' || entry.status === 'REJECTED')) {
      history.push({
        kind: entry.status === 'APPROVED' ? 'extension_approved' : 'extension_rejected',
        at: timestamp(entry.reviewedAt),
        note: str(entry.rejectionReason ?? ''),
      })
    }
  }
  return {
    id: id(row.id),
    status,
    history: history.sort(
      (a, b) => (b.at ? Date.parse(b.at) : Infinity) - (a.at ? Date.parse(a.at) : Infinity),
    ),
    eventId: row.event ? id(record(row.event).id) : '',
    taskName: row.taskType ? str(record(row.taskType).name) : 'Без задачи',
    incidents: list(row.returnIssues).map((issue) => ({
      id: id(issue.id),
      type: str(issue.issueType ?? 'OTHER'),
      photos: Array.isArray(issue.photoUrls) ? issue.photoUrls.map(str) : [],
      unitId: id(issue.unitId),
      description: str(issue.description),
      resolved: flag(issue.isResolved),
      notes: str(issue.resolutionNotes ?? ''),
    })),

    rejectionReason: str(row.rejectionReason ?? ''),
    eventName: row.event ? str(record(row.event).title) : 'Без мероприятия',
    items: items.map((item) => ({
      lineId: id(item.id),
      id: id(item.modelId),
      name: str(item.modelName),
      quantity: Number(id(item.quantity)),
    })),
    equipmentIds: items.map((item) => id(item.modelId)),
    units: items.flatMap((item) =>
      list(item.assignedUnits).map((unit) => ({
        id: id(unit.unitId),
        modelId: id(item.modelId),
        number: str(unit.inventoryNumber),
        storage: storageAddress(unit.storageLocation),
      })),
    ),
    range: { start: date(row.startDate), end: date(row.endDate) },
    comment: str(row.purpose),
    location: str(row.usageLocation),
    extension: pending
      ? { requestedEnd: date(pending.newEndDate), reason: str(pending.reason) }
      : undefined,
  }
}
export async function loadRequests() {
  return list(await api('/requests?mine=true')).map(readRequest)
}
export async function createRequest(draft: RequestDraftData) {
  return readRequest(
    await api('/requests', 'POST', {
      eventId: draft.eventId ? Number(draft.eventId) : null,
      taskTypeId: draft.taskTypeId ? Number(draft.taskTypeId) : null,
      purpose: draft.comment.trim(),
      usageLocation: draft.location.trim(),
      usageLocationType: draft.usageLocationType ?? 'OTHER',
      startDate: draft.range.start,
      endDate: draft.range.end,
      items: draft.equipmentIds.map((modelId) => ({
        modelId: Number(modelId),
        quantity: draft.quantities?.[modelId] ?? 1,
      })),
    }),
  )
}

export async function changeRequest(request: StudentRequest, action: RequestAction) {
  const path = '/requests/' + request.id + '/'
  switch (action.type) {
    case 'extend':
      return readRequest(
        await api(path + 'extensions', 'POST', {
          newEndDate: action.requestedEnd,
          reason: action.reason.trim(),
        }),
      )
    case 'cancel':
      return readRequest(await api(path + 'cancel', 'POST'))
    case 'receive':
      return readRequest(await api(path + 'pickup', 'POST'))
    case 'return': {
      const issues = action.issues
      return readRequest(
        await api(path + 'return', 'POST', { hasIssues: issues.length > 0, issues }),
      )
    }
  }
}
