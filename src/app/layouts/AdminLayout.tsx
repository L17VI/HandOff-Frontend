import { userRoleLabels, type UserProfile } from '../../features/users'
import type { ReactNode } from 'react'
import { Icon, type IconName } from '../../shared/ui/Icon'

export type AdminSection =
  | 'overview'
  | 'models'
  | 'units'
  | 'categories'
  | 'recommendations'
  | 'profile'
  | 'storage'
  | 'users'
  | 'settings'
  | 'archive'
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
  { label: 'Обзор', icon: 'dashboard', page: 'overview', href: '#/admin/overview' },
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
  { label: 'Модели', icon: 'box', page: 'models', href: '#/admin/models' },
  { label: 'Экземпляры', icon: 'box', page: 'units', href: '#/admin/units', forCurator: true },
  { label: 'Категории', icon: 'clipboard', page: 'categories', href: '#/admin/categories' },
  { label: 'Рекомендации', icon: 'plus', page: 'recommendations', href: '#/admin/recommendations' },
  { label: 'Места хранения', icon: 'pin', page: 'storage', href: '#/admin/storage' },
  {
    label: 'Мероприятия',
    icon: 'calendar',
    page: 'events',
    href: '#/staff/events',
    forCurator: true,
  },
  { label: 'Пользователи', icon: 'user', page: 'users', href: '#/admin/users' },
  {
    label: 'Уведомления',
    icon: 'bell',
    page: 'notifications',
    href: '#/staff/notifications',
    forCurator: true,
  },
  { label: 'Архив', icon: 'box', page: 'archive', href: '#/admin/archive' },
  { label: 'Настройки', icon: 'sliders', page: 'settings', href: '#/admin/settings' },
]

export function AdminLayout({
  page,
  user,
  onLogout,
  notificationControl,
  children,
}: {
  page: AdminSection
  user: UserProfile
  onLogout: () => void
  notificationControl: ReactNode
  children: ReactNode
}) {
  const curator = user.role !== 'admin'
  const visibleSections =
    user.role === 'eventCurator' ? sections.filter((section) => section.forCurator) : sections
  const activeSection = page
  return (
    <div className="admin-shell">
      <a
        className="admin-skip"
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main')?.focus()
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
            <strong>{user.name}</strong>
            <small>{userRoleLabels[user.role]}</small>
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
        <div className="flex items-center gap-3">
          <a href="#/profile">Профиль</a>
          {notificationControl}
        </div>
      </header>

      <main
        id="main"
        className="admin-main"
        tabIndex={-1}
      >
        {children}
      </main>
    </div>
  )
}
