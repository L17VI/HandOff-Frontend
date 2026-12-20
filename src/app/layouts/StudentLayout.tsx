import { useRef, type MouseEvent, type ReactNode } from 'react'
import { Icon } from '../../shared/ui/Icon'
import { userRoleLabels, type UserProfile } from '../../features/users'

interface StudentLayoutProps {
  children: ReactNode
  user: UserProfile
  notificationControl: ReactNode
  activeSection?: 'admin' | 'catalog' | 'requests' | 'events' | 'profile' | 'notifications'
  personal?: boolean
  draftCount?: number
}

const staffLinks = [
  { id: 'admin', href: '#/admin', label: 'Управление', current: 'location' },
  { id: 'requests', href: '#/requests', label: 'Заявки', current: 'location' },
  { id: 'events', href: '#/events', label: 'Мероприятия', current: 'page' },
] as const
const navigationLinks = [
  { id: 'catalog', href: '#/', label: 'Каталог', current: 'location' },
  { id: 'requests', href: '#/requests', label: 'Мои заявки', current: 'location' },
  { id: 'events', href: '#/events', label: 'Мероприятия', current: 'page' },
] as const

export function StudentLayout({
  children,
  user,
  notificationControl,
  activeSection = 'catalog',
  personal = false,
  draftCount = 0,
}: StudentLayoutProps) {
  const staff = !personal && user.role !== 'student'
  const links = staff ? staffLinks : navigationLinks
  const mainRef = useRef<HTMLElement>(null)

  function skipToContent(event: MouseEvent<HTMLAnchorElement>) {
    // Hash используется маршрутизатором, поэтому переносим фокус без смены URL.
    event.preventDefault()
    mainRef.current?.focus()
    mainRef.current?.scrollIntoView({ block: 'start' })
  }

  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main"
        onClick={skipToContent}
      >
        Перейти к содержимому
      </a>
      <header className="student-header">
        <a
          className="brand"
          href="#/"
          aria-label={staff ? 'handoff, заявки' : 'handoff, каталог'}
        >
          <span className="brand-symbol">
            <Icon name="box" />
          </span>
          <span>handoff</span>
        </a>
        <nav
          className="student-nav"
          aria-label="Основная навигация"
        >
          {links.map((link) => (
            <a
              key={link.id}
              href={link.href}
              className={`nav-link ${activeSection === link.id ? 'is-active' : ''}`}
              aria-current={activeSection === link.id ? link.current : undefined}
            >
              {link.label}
              {link.id === 'requests' && draftCount > 0 && (
                <span className="draft-count">{draftCount}</span>
              )}
              {activeSection === link.id && (
                <svg
                  viewBox="0 0 60 8"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M1 5Q8-1 15 5T29 5T43 5T59 5"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  />
                </svg>
              )}
            </a>
          ))}
        </nav>
        <div className="header-account">
          {notificationControl}
          <a
            href="#/profile"
            className="account-button"
            aria-label={`Профиль: ${user.name}`}
            aria-current={activeSection === 'profile' ? 'page' : undefined}
          >
            <span className="account-text">
              <strong>{user.name}</strong>
              <span>
                {user.trusted && user.role === 'student'
                  ? 'Доверенный студент'
                  : userRoleLabels[user.role]}
              </span>
            </span>
            <span className="avatar">{user.initials}</span>
          </a>
        </div>
      </header>
      <main
        ref={mainRef}
        id="main"
        tabIndex={-1}
      >
        {children}
      </main>
    </div>
  )
}
