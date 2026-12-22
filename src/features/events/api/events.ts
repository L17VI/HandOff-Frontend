import { api } from '../../../shared/api/client'
import { list, id, str, date, record, timestamp } from '../../../shared/api/decode'
import type { LabEvent } from '../model/event'
function readEvent(row: Record<string, unknown>): LabEvent {
  return {
    description: str(row.description ?? ''),
    startTime: timestamp(row.startDate),
    endTime: timestamp(row.endDate),
    id: id(row.id),
    name: str(row.title),
    shortName: str(row.title),
    range: { start: date(row.startDate), end: date(row.endDate) },
    venue: str(row.venue ?? ''),
    kind: row.eventType === 'EXTERNAL' ? 'external' : 'internal',
    bookings: [],
  }
}
export async function loadEvents() {
  return list(await api('/events')).map(readEvent)
}
export function eventInput(value: string) {
  return new Date(value).toISOString().slice(0, 16)
}
export function eventHours(event: LabEvent) {
  return (
    eventInput(event.startTime).slice(11) + ' – ' + eventInput(event.endTime).slice(11) + ' UTC'
  )
}
export async function saveEvent(form: FormData, event?: LabEvent) {
  if (event) {
    const current = readEvent(record(await api('/events/' + event.id)))
    if (JSON.stringify(current) !== JSON.stringify({ ...event, bookings: [] })) {
      throw new Error('Мероприятие изменилось. Обновите страницу перед сохранением.')
    }
  }
  const startDate = str(form.get('startDate'))
  const endDate = str(form.get('endDate'))
  if (endDate <= startDate) {
    throw new Error('Окончание должно быть позже начала мероприятия.')
  }
  const title = str(form.get('title')).trim()
  if (!title) {
    throw new Error('Введите название мероприятия.')
  }
  const body = {
    title,
    venue: str(form.get('venue')).trim(),
    description: str(form.get('description')).trim(),
    eventType: str(form.get('eventType')),
    startDate:
      event && eventInput(event.startTime) === startDate ? event.startTime : startDate + ':00Z',
    endDate: event && eventInput(event.endTime) === endDate ? event.endTime : endDate + ':00Z',
  }
  return readEvent(
    record(await api(event ? '/events/' + event.id : '/events', event ? 'PUT' : 'POST', body)),
  )
}

export function deleteEvent(id: string) {
  return api('/events/' + id, 'DELETE')
}
