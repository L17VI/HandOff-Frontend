import type { LabEvent } from '../../features/events'
import { Models } from './equipment/Models'
import { Stock } from './equipment/Stock'
import { Categories, Recommendations } from './equipment/Reference'
import { Users } from './users/Users'
import { Storage } from './storage/Storage'
import { Settings } from './settings/Settings'
import { Overview } from './dashboard/Overview'
import type { StaffRequest } from '../../features/requests'

const navigation = [
  ['overview', 'Обзор'],
  ['users', 'Пользователи'],
  ['models', 'Модели'],
  ['units', 'Экземпляры'],
  ['categories', 'Категории'],
  ['recommendations', 'Рекомендации'],
  ['storage', 'Хранение'],
  ['settings', 'Правила'],
]
interface Props {
  route: string
  events: LabEvent[]
  requests: StaffRequest[]
  role: 'admin' | 'curator' | 'eventCurator'
}
export function Management({ route, events, role, requests }: Props) {
  const admin = role === 'admin'
  const limited = role === 'eventCurator'
  const pages = limited ? navigation.filter(([id]) => id === 'units') : navigation
  const current = route.split('/')[2] || pages[0][0]
  function content() {
    if (current === 'units') {
      return <Stock admin={admin} />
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
        case 'settings':
          return <Settings admin={admin} />
      }
    }
    return <p role="alert">Раздел недоступен.</p>
  }
  return (
    <div className="staff-page management">
      <nav
        className="admin-nav"
        aria-label="Разделы управления"
      >
        {pages.map(([id, label]) => (
          <a
            key={id}
            href={'#/admin/' + id}
            aria-current={current === id ? 'page' : undefined}
          >
            {label}
          </a>
        ))}
      </nav>
      <div
        className="min-w-0"
        key={current}
      >
        {content()}
      </div>
    </div>
  )
}
