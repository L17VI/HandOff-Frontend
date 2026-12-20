import { useEffect, useState, type ReactNode } from 'react'
import { loadEquipment, EquipmentContext } from '../features/equipment'
import { loadEvents } from '../features/events'
import { loadProfile } from '../features/users/api/profile'
import { loadRequests } from '../features/requests/api/requests'
import { message, signOut } from '../shared/api/client'

async function load(personal: boolean) {
  const user = await loadProfile()
  if (user.role !== 'student' && !(personal && user.canBook)) {
    return { user, catalog: [], events: await loadEvents(), requests: [] }
  }
  const [catalog, events, requests] = await Promise.all([
    loadEquipment(),
    loadEvents(),
    loadRequests(),
  ])
  return { user, catalog, events, requests }
}
export type StudentData = Awaited<ReturnType<typeof load>>
export function StudentProvider({
  personal,
  children,
}: {
  personal: boolean
  children: (data: StudentData) => ReactNode
}) {
  const [data, setData] = useState<StudentData>()
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    load(personal)
      .then((result) => {
        if (active) {
          setData(result)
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
  }, [revision, personal])
  if (!data) {
    return (
      <main
        className="catalog-empty"
        role="status"
      >
        {error ? (
          <>
            <p>{error}</p>
            <button
              className="request-primary"
              onClick={() => {
                setError('')
                setRevision(revision + 1)
              }}
            >
              Повторить
            </button>
            <button onClick={signOut}>Выйти</button>
          </>
        ) : (
          'Загружаем данные…'
        )}
      </main>
    )
  }
  return (
    <EquipmentContext.Provider value={data.catalog}>{children(data)}</EquipmentContext.Provider>
  )
}
