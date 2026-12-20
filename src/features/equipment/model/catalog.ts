import { createContext, useContext, useEffect, useState } from 'react'
import { message } from '../../../shared/api/client'
import { loadEquipment } from '../api/catalog'
import type { Equipment } from './equipment'
import type { DateRange } from './availability'

export const EquipmentContext = createContext<Equipment[]>([])
export function useEquipment() {
  return useContext(EquipmentContext)
}

export function useAvailability({ start, end }: DateRange) {
  const base = useEquipment()
  const [result, setResult] = useState<{ key: string; items: Equipment[]; error?: string }>()
  const key = start && end && start <= end ? start + '/' + end : ''
  useEffect(() => {
    if (!key) {
      return
    }
    let active = true
    loadEquipment({ start, end })
      .then((items) => {
        if (active) {
          setResult({ key, items })
        }
      })
      .catch((error) => {
        if (active) {
          setResult({ key, items: [], error: message(error) })
        }
      })
    return () => {
      active = false
    }
  }, [start, end, key])
  if (!key) {
    return { items: base, pending: false, error: undefined }
  }
  return result?.key === key
    ? { ...result, pending: false }
    : { items: [], pending: true, error: undefined }
}
