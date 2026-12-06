import type { ReactNode } from 'react'
import { Icon, type IconName } from '../../shared/ui/Icon'
import { Modal } from '../../shared/ui/Modal'
import type { OverviewRequest } from '../../features/lab-overview/overviewMocks'

export type AdminSection = 'overview' | 'catalog' | 'storage' | 'users' | 'settings' | 'management'

const sections: { label: string; icon: IconName; page?: AdminSection; href?: string }[] = [
  { label: 'Обзор', icon: 'dashboard', page: 'overview', href: '#/admin' },
  { label: 'Заявки', icon: 'clipboard' },
  { label: 'Выдача и возврат', icon: 'return' },
  { label: 'Каталог', icon: 'box', page: 'catalog', href: '#/admin/catalog' },
  { label: 'Места хранения', icon: 'pin', page: 'storage', href: '#/admin/storage' },
  { label: 'Мероприятия', icon: 'calendar' },
  { label: 'Пользователи', icon: 'user', page: 'users', href: '#/admin/users' },
  { label: 'Доступ и хранение', icon: 'shield', page: 'management', href: '#/admin/management' },
  { label: 'Настройки', icon: 'sliders', page: 'settings', href: '#/admin/settings' },
]

export function AdminLayout({
  page,
  onLogout,
  requests,
  children,
}: {
  page: AdminSection
  onLogout: () => void
  requests: OverviewRequest[]
  children: ReactNode
}) {
  const newRequests = requests.filter((request) => request.status === 'pending')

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
          href="#/admin"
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
          {sections.map((section) =>
            section.href ? (
              <a
                key={section.label}
                href={section.href}
                aria-current={page === section.page ? 'page' : undefined}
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
            <strong>Влада Сергеевна</strong>
            <small>Администратор</small>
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
        <span>Управление лабораторией</span>
        <Modal
          title="Уведомления"
          trigger={<Icon name="bell" />}
          triggerClassName="admin-icon-button"
          triggerLabel="Уведомления"
        >
          <ul className="admin-dialog-list">
            {newRequests.map((request) => (
              <li key={request.id}>
                <strong>Новая заявка № {request.id}</strong>
                <span>{request.requester}</span>
              </li>
            ))}
          </ul>
        </Modal>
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
