import type { collectIssues } from './issues'
import { defaultRange } from '../../equipment/model/availability'
import type { DateRange } from '../../equipment'

export interface RequestDraftData {
  quantities?: Record<string, number>
  equipmentIds: string[]
  range: DateRange
  usageLocationType?: 'UNIVERSITY_BUILDING' | 'EXTERNAL_VENUE' | 'OTHER'
  taskTypeId?: string
  eventId: string
  location: string
  comment: string
}

export interface StudentRequest extends RequestDraftData {
  id: string
  units: { id: string; modelId: string; number: string; storage: string }[]
  status:
    | 'overdue'
    | 'dispute'
    | 'expired'
    | 'pending'
    | 'approved'
    | 'issued'
    | 'return_pending'
    | 'returned'
    | 'rejected'
    | 'cancelled'
  history: RequestHistoryEntry[]
  extension?: { requestedEnd: string; reason: string }
  taskName: string
  incidents: {
    type: string
    photos: string[]
    id: string
    unitId: string
    description: string
    resolved: boolean
    notes: string
  }[]
  rejectionReason: string
  eventName: string
  items: { lineId: string; id: string; name: string; quantity: number }[]
}

export interface RequestHistoryEntry {
  title?: string
  kind:
    | 'transition'
    | 'submitted'
    | 'rejected'
    | 'approved'
    | 'received'
    | 'return_marked'
    | 'returned'
    | 'cancelled'
    | 'extension_requested'
    | 'extension_approved'
    | 'extension_rejected'
  at?: string
  note?: string
}

export type RequestAction =
  | { type: 'receive' }
  | { type: 'return'; issues: Awaited<ReturnType<typeof collectIssues>> }
  | { type: 'cancel' }
  | { type: 'extend'; requestedEnd: string; reason: string }

export type RequestErrors = Partial<Record<'start' | 'end' | 'equipment', string>>

export function createEmptyDraft(): RequestDraftData {
  return {
    equipmentIds: [],
    range: defaultRange(),
    eventId: '',
    location: '',
    comment: '',
  }
}
