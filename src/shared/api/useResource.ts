import { useEffect, useState } from 'react'
import { message } from './client'
export function useResource<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    load()
      .then((result) => {
        if (active) {
          setData(result)
          setError('')
        }
      })
      .catch((reason) => {
        if (active) {
          setError(message(reason))
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [load, revision])
  function refresh() {
    setLoading(true)
    setRevision((value) => value + 1)
  }
  return { data, error, loading, refresh }
}
