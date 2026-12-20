export interface LabNotification {
  id: string
  requestId: string
  kind: 'return_reminder' | 'approved' | 'info'
  title: string
  description: string
  at: string
  read: boolean
}
