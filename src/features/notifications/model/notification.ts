export interface LabNotification {
  id: string
  requestId: string
  kind:
    | 'return_reminder'
    | 'approved'
    | 'returned'
    | 'rejected'
    | 'staff_cancelled'
    | 'extension_approved'
    | 'extension_rejected'
  note?: string
  at: string
  read: boolean
}
