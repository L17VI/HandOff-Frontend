import { useState, useEffect } from 'react'
import { api } from '../../../shared/api/client'
import { record } from '../../../shared/api/decode'
import { addDays } from './availability'

export function useBusyDays(id: string, first: string, today: string, closed: boolean) {
  const key = id + '/' + first
  const [result, setResult] = useState<{ key: string; busyDays: Set<string>; failed: boolean }>()
  useEffect(() => {
    if (closed) {
      return
    }
    let active = true
    const busyDays = new Set<string>()
    let failed = false
    // Если один экземпляр свободен на весь период, проверять дни по отдельности не нужно.
    async function check(start: string, end: string): Promise<void> {
      if (!active || end < start) {
        return
      }
      const query = new URLSearchParams({ startDate: start, endDate: end })
      try {
        const row = record(await api('/equipment-models/' + id + '?' + query))
        if (typeof row.availableUnitsCount !== 'number') {
          failed = true
          return
        }
        if (row.availableUnitsCount > 0) {
          return
        }
        if (start === end) {
          busyDays.add(start)
          return
        }
        const dayCount = (Date.parse(end) - Date.parse(start)) / 86400000
        const middle = addDays(start, Math.floor(dayCount / 2))
        await check(start, middle)
        await check(addDays(middle, 1), end)
      } catch {
        failed = true
      }
    }
    const start = first < today ? today : first
    async function load() {
      const end = addDays(first, 20)
      await Promise.all([
        check(start, addDays(first, 9)),
        check(addDays(first, 10) < start ? start : addDays(first, 10), end),
      ])
      if (active) {
        setResult({ key, busyDays, failed })
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [id, first, key, today, closed])
  return !closed && result?.key === key
    ? { ...result, loading: false }
    : { busyDays: new Set<string>(), failed: false, loading: !closed }
}
