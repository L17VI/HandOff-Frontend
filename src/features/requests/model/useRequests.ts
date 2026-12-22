import { useEffect, useState } from 'react'
import type { DateRange } from '../../equipment'
import { createEmptyDraft, type RequestAction, type StudentRequest } from './draft'
import { createRequest, changeRequest, loadRequests } from '../api/requests'
import { message } from '../../../shared/api/client'
export function useRequests(initial: StudentRequest[]) {
  const [draft, setDraft] = useState(createEmptyDraft)
  const [requests, setRequests] = useState(initial)
  const [syncError, setSyncError] = useState('')
  useEffect(() => {
    let active = true
    async function sync() {
      try {
        const latest = await loadRequests()
        if (active) {
          setRequests((current) => (current === requests ? latest : current))
          setSyncError('')
        }
      } catch (error) {
        if (active) {
          setSyncError(message(error))
        }
      }
    }
    window.addEventListener('focus', sync)
    window.addEventListener('handoff:notification', sync)
    return () => {
      active = false
      window.removeEventListener('focus', sync)
      window.removeEventListener('handoff:notification', sync)
    }
  }, [requests])

  function addEquipment(equipmentId: string, range: DateRange, quantity = 1) {
    setDraft((current) => ({
      ...current,
      taskTypeId: undefined,
      range: { ...range },
      quantities: {
        ...current.quantities,
        [equipmentId]: current.equipmentIds.includes(equipmentId)
          ? (current.quantities?.[equipmentId] ?? quantity)
          : quantity,
      },
      equipmentIds: current.equipmentIds.includes(equipmentId)
        ? current.equipmentIds
        : [...current.equipmentIds, equipmentId],
    }))
  }

  function removeEquipment(equipmentId: string) {
    setDraft((current) => ({
      ...current,
      taskTypeId: undefined,
      equipmentIds: current.equipmentIds.filter((id) => id !== equipmentId),
    }))
  }

  async function submitRequest() {
    try {
      const request = await createRequest(draft)
      setRequests((current) => [request, ...current])
      setDraft(createEmptyDraft())
      window.location.hash = '/requests/' + request.id + '/sent'
      return {}
    } catch (error) {
      return { equipment: message(error) }
    }
  }
  async function actOnRequest(id: string, action: RequestAction) {
    const current = requests.find((request) => request.id === id)
    if (!current) {
      return 'Заявка не найдена.'
    }
    try {
      const updated = await changeRequest(current, action)
      setRequests((items) => items.map((item) => (item.id === id ? updated : item)))
    } catch (error) {
      return message(error)
    }
  }
  return {
    syncError,
    draft,
    setDraft,
    requests,
    addEquipment,
    removeEquipment,
    submitRequest,
    actOnRequest,
  }
}
