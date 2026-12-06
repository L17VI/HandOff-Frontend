import { useState, type Dispatch, type SetStateAction } from 'react'
import type { DateRange, Equipment } from '../../equipment'
import { createEmptyDraft, type RequestAction, type StudentRequest } from './draft'
import { applyRequestAction } from './actions'
import { useLabEvents } from '../../events'
import { validateRequest } from './validation'

export function useRequests(
  maxBookingDays: number,
  equipment: Equipment[],
  requests: StudentRequest[],
  setRequests: Dispatch<SetStateAction<StudentRequest[]>>,
  lastRequestId: number,
) {
  const events = useLabEvents()
  const [draft, setDraft] = useState(createEmptyDraft)

  function addEquipment(equipmentId: string, range: DateRange) {
    setDraft((current) => ({
      ...current,
      range: { ...range },
      equipmentIds: current.equipmentIds.includes(equipmentId)
        ? current.equipmentIds
        : [...current.equipmentIds, equipmentId],
    }))
  }

  function removeEquipment(equipmentId: string) {
    setDraft((current) => ({
      ...current,
      equipmentIds: current.equipmentIds.filter((id) => id !== equipmentId),
    }))
  }

  function submitRequest() {
    const errors = validateRequest(draft, maxBookingDays, equipment, events)
    if (Object.keys(errors).length) {
      return errors
    }
    const nextId = lastRequestId + 1
    const request: StudentRequest = {
      ...draft,
      equipmentIds: [...draft.equipmentIds],
      range: { ...draft.range },
      location: draft.location.trim(),
      comment: draft.comment.trim(),
      id: String(nextId).padStart(3, '0'),
      status: 'pending',
      history: [{ kind: 'submitted', at: new Date().toISOString() }],
    }
    setRequests((current) => [request, ...current])
    setDraft(createEmptyDraft())
    window.location.hash = `/requests/${request.id}/sent`
    return {}
  }

  function actOnRequest(id: string, action: RequestAction) {
    const current = requests.find((request) => request.id === id)
    if (!current) {
      return 'Заявка не найдена.'
    }
    const result = applyRequestAction(current, action, new Date().toISOString())
    if ('error' in result) {
      return result.error
    }
    setRequests((items) => items.map((request) => (request.id === id ? result.request : request)))
    return undefined
  }

  return { draft, setDraft, requests, addEquipment, removeEquipment, submitRequest, actOnRequest }
}
