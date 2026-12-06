import type { ReactNode } from 'react'
import { Icon, type IconName } from '../../shared/ui/Icon'

export type AdminSection =
  | 'overview'
  | 'catalog'
  | 'storage'
  | 'users'
  | 'settings'
  | 'management'
  | 'requests'
  | 'returns'
  | 'events'
  | 'notifications'

const sections: {
  label: string
  icon: IconName
  page?: AdminSection
  href?: string
  forCurator?: boolean
}[] = [
  { label: 'Обзор', icon: 'dashboard', page: 'overview', href: '#/admin' },
  {
    label: 'Заявки',
    icon: 'clipboard',
    page: 'requests',
    href: '#/staff/requests',
    forCurator: true,
  },
  {
    label: 'Выдача и возврат',
    icon: 'return',
    page: 'returns',
    href: '#/staff/returns',
    forCurator: true,
  },
  { label: 'Каталог', icon: 'box', page: 'catalog', href: '#/admin/catalog' },
  { label: 'Места хранения', icon: 'pin', page: 'storage', href: '#/admin/storage' },
  {
    label: 'Мероприятия',
    icon: 'calendar',
    page: 'events',
    href: '#/staff/events',
    forCurator: true,
  },
  { label: 'Пользователи', icon: 'user', page: 'users', href: '#/admin/users' },
  { label: 'Доступ и хранение', icon: 'shield', page: 'management', href: '#/admin/management' },
  { label: 'Настройки', icon: 'sliders', page: 'settings', href: '#/admin/settings' },
]

export function AdminLayout({
  page,
  role,
  onLogout,
  unreadCount,
  children,
}: {
  page: AdminSection
  role: 'admin' | 'curator'
  onLogout: () => void
  unreadCount: number
  children: ReactNode
}) {
  const curator = role === 'curator'
  const visibleSections = curator ? sections.filter((section) => section.forCurator) : sections
  const activeSection = page === 'notifications' ? 'requests' : page

  return (
    <div className="admin-shell">
      <a
        className="admin-skip"
        href="#admin-main"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('admin-main')?.focus()
        }}
      >
        К основному содержанию
      </a>
      <aside className="admin-sidebar">
        <a
          className="admin-brand"
          href={curator ? '#/staff/requests' : '#/admin'}
        >
          <Icon name="box" /> handoff
        </a>
        <p className="admin-lab-name">
          Лаборатория
          <br />
          цифрового искусства
        </p>
        <nav
          className="admin-nav"
          aria-label="Управление лабораторией"
        >
          {visibleSections.map((section) =>
            section.href ? (
              <a
                key={section.label}
                href={section.href}
                aria-current={activeSection === section.page ? 'page' : undefined}
              >
                <Icon name={section.icon} /> {section.label}
              </a>
            ) : (
              <span
                className="admin-nav-future"
                key={section.label}
                aria-disabled="true"
              >
                <Icon name={section.icon} /> {section.label}
              </span>
            ),
          )}
        </nav>
        <div className="admin-account">
          <div>
            <strong>{curator ? 'Екатерина Волкова' : 'Влада Сергеевна'}</strong>
            <small>{curator ? 'Куратор' : 'Администратор'}</small>
          </div>
          <button
            type="button"
            className="admin-icon-button"
            aria-label="Выйти"
            onClick={onLogout}
          >
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <header className="admin-topbar">
        <span>{curator ? 'Рабочее место куратора' : 'Управление лабораторией'}</span>
        <a
          className="admin-icon-button staff-notification-link"
          href="#/staff/notifications"
          aria-current={page === 'notifications' ? 'page' : undefined}
          aria-label={unreadCount ? `Уведомления, непрочитанных: ${unreadCount}` : 'Уведомления'}
        >
          <Icon name="bell" />
          {unreadCount > 0 && (
            <span aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>
          )}
        </a>
      </header>

      <main
        id="admin-main"
        className="admin-main"
        tabIndex={-1}
      >
        {children}
      </main>
    </div>
  )
}
