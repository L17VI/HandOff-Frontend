import type { DateRange } from '../../equipment'

export interface RequestDraftData {
  equipmentIds: string[]
  range: DateRange
  eventId: string
  location: string
  comment: string
}

export interface StudentRequest extends RequestDraftData {
  id: string
  status:
    | 'pending'
    | 'approved'
    | 'issued'
    | 'return_pending'
    | 'dispute'
    | 'returned'
    | 'rejected'
    | 'cancelled'
  history: RequestHistoryEntry[]
  rejectionReason?: string
  ownerApproval?: 'confirmed' | 'deferred'
  extension?: { requestedEnd: string; reason: string }
  returnInspection?: { items: Record<string, ReturnItemState>; issue: ReturnIssue; comment: string }
  returnReport?: { returnedEquipmentIds: string[]; issue: string; submittedAt: string }
}

export type ReturnItemState = 'unchecked' | 'present' | 'missing' | 'damaged'
export type ReturnIssue = 'incomplete' | 'damage' | 'other'

export interface RequestHistoryEntry {
  kind:
    | 'submitted'
    | 'approved'
    | 'received'
    | 'return_marked'
    | 'return_disputed'
    | 'returned'
    | 'cancelled'
    | 'staff_cancelled'
    | 'extension_requested'
    | 'extension_approved'
    | 'extension_rejected'
    | 'rejected'
    | 'overlap_found'
  at: string
  note?: string
}

export type RequestAction =
  | { type: 'receive' }
  | { type: 'return'; returnedEquipmentIds: string[]; issue: string }
  | { type: 'cancel' }
  | { type: 'extend'; requestedEnd: string; reason: string }

export type RequestErrors = Partial<Record<'start' | 'end' | 'eventId' | 'equipment', string>>

export function createEmptyDraft(): RequestDraftData {
  return {
    equipmentIds: [],
    range: { start: '2026-11-18', end: '2026-11-20' },
    eventId: '',
    location: '',
    comment: '',
  }
}
