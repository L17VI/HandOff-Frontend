import { Archive } from './Archive'
import type { LabEvent } from '../../features/events'
import { Models } from './equipment/Models'
import { Stock } from './equipment/Stock'
import { Categories, Recommendations } from './equipment/Reference'
import { Users } from './users/Users'
import { Storage } from './storage/Storage'
import { Settings } from './settings/Settings'
import { Overview } from './dashboard/Overview'
import type { StaffRequest } from '../../features/requests'

interface Props {
  refreshEvents: () => void
  route: string
  events: LabEvent[]
  requests: StaffRequest[]
  role: 'admin' | 'curator' | 'eventCurator'
}
export function Management({ refreshEvents, route, events, role, requests }: Props) {
  const admin = role === 'admin'
  const limited = role === 'eventCurator'
  const current = route.split('/')[2] || (limited ? 'units' : 'overview')
  function content() {
    if (current === 'units') {
      return (
        <Stock
          admin={admin}
          requests={requests}
        />
      )
    }
    if (!limited) {
      switch (current) {
        case 'overview':
          return (
            <Overview
              requests={requests}
              admin={admin}
            />
          )
        case 'users':
          return (
            <Users
              admin={admin}
              events={events}
            />
          )
        case 'models':
          return <Models admin={admin} />
        case 'categories':
          return <Categories admin={admin} />
        case 'recommendations':
          return <Recommendations admin={admin} />
        case 'storage':
          return <Storage admin={admin} />
        case 'archive':
          return (
            <Archive
              admin={admin}
              refreshEvents={refreshEvents}
            />
          )
        case 'settings':
          return <Settings admin={admin} />
      }
    }
    return <p role="alert">Раздел недоступен.</p>
  }
  return (
    <div className="staff-page management">
      <div
        className="grid min-w-0 grid-cols-1 gap-5"
        key={current}
      >
        {content()}
      </div>
    </div>
  )
}
