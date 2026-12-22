import { useEffect, useState, useRef } from 'react'
import { message } from '../../../shared/api/client'
import { loadRequestDetail, loadQueue, type StaffRequest } from '../api/staff'

export function useQueue(requestId?: string) {
  const [requests, setRequests] = useState<StaffRequest[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [revision, setRevision] = useState(0)
  const generation = useRef(0)
  function refresh() {
    generation.current++
    setLoading(true)
    setRevision((value) => value + 1)
  }
  useEffect(() => {
    const current = generation.current
    let active = true
    async function sync() {
      try {
        const next = await loadQueue()
        if (requestId && next.some((item) => item.id === requestId)) {
          const detail = await loadRequestDetail(requestId)
          const index = next.findIndex((item) => item.id === requestId)
          next[index] = detail
        }
        if (active && generation.current === current) {
          setRequests(next)
          setError('')
        }
      } catch (reason) {
        if (active && generation.current === current) {
          setError(message(reason))
        }
      } finally {
        if (active && generation.current === current) {
          setLoading(false)
        }
      }
    }
    void sync()
    window.addEventListener('focus', refresh)
    window.addEventListener('handoff:notification', refresh)
    return () => {
      active = false
      window.removeEventListener('focus', refresh)
      window.removeEventListener('handoff:notification', refresh)
    }
  }, [revision, requestId])
  function update(request: StaffRequest) {
    setRequests((current) => current.map((item) => (item.id === request.id ? request : item)))
    refresh()
  }
  return { requests, error, loading, refresh, update }
}
