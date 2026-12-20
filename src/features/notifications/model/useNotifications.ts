import { useEffect, useState } from 'react'
import { message } from '../../../shared/api/client'
import { loadNotifications, markNotificationsRead } from '../api/notifications'
import type { LabNotification } from './notification'
import type { StudentRequest } from '../../requests'

export function useNotifications(requests: StudentRequest[]) {
  const [notifications, setNotifications] = useState<LabNotification[]>([])
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    function refresh() {
      if (!document.hidden) {
        setRevision((value) => value + 1)
      }
    }
    const timer = window.setInterval(refresh, 60000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  useEffect(() => {
    let active = true
    loadNotifications()
      .then((entries) => {
        if (active) {
          setNotifications(entries)
          setError('')
        }
      })
      .catch((reason) => {
        if (active) {
          setError(message(reason))
        }
      })
    return () => {
      active = false
    }
  }, [requests, revision])
  async function mark(id?: string) {
    try {
      await markNotificationsRead(id)
      setRevision((current) => current + 1)
    } catch (reason) {
      setError(message(reason))
    }
  }
  return {
    notifications,
    error,
    markRead: (id: string) => mark(id),
    markAllRead: () => mark(),
  }
}
