import type { DateRange } from '../../equipment'

export interface LabEvent {
  id: string
  description: string
  startTime: string
  endTime: string
  name: string
  shortName: string
  range: DateRange
  venue: string
  kind: 'internal' | 'external'
  bookings: { equipmentId: string; range: DateRange }[]
}

export const eventKindLabels: Record<LabEvent['kind'], string> = {
  internal: 'Внутреннее',
  external: 'Внешнее',
}
