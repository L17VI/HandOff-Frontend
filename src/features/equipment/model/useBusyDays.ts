import { useState, useEffect } from 'react'
import { api } from '../../../shared/api/client'
import { record, list, date } from '../../../shared/api/decode'
import { addDays } from './availability'

export function useBusyDays(id: string, first: string, closed: boolean) {
  const key = id + '/' + first
  const [result, setResult] = useState<{ key: string; busyDays: Set<string>; failed: boolean }>()
  useEffect(() => {
    if (closed) {
      return
    }
    let active = true
    const busyDays = new Set<string>()
    let failed = false
    async function load() {
      const query = new URLSearchParams({ from: first, to: addDays(first, 20) })
      try {
        const days = list(
          record(await api('/equipment-models/' + id + '/availability?' + query)).days,
        )
        if (days.length !== 21) {
          throw new Error('Неполный календарь')
        }
        days.forEach((entry, index) => {
          const day = date(entry.date)
          if (day !== addDays(first, index) || typeof entry.availableUnits !== 'number') {
            throw new Error('Не удалось прочитать календарь')
          }
          if (entry.availableUnits === 0) {
            busyDays.add(day)
          }
        })
      } catch {
        failed = true
      }
      if (active) {
        setResult({ key, busyDays, failed })
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [id, first, key, closed])
  return !closed && result?.key === key
    ? { ...result, loading: false }
    : { busyDays: new Set<string>(), failed: false, loading: !closed }
}
