import { LabOverviewPage } from '../LabOverviewPage'
import type { StaffRequest } from '../../../features/requests'
import { Section } from '../shared/Section'
import { loadSummary } from '../../../features/equipment/api/summary'

const adminSummary = () => loadSummary(true)
const curatorSummary = () => loadSummary(false)
export function Overview({ requests, admin }: { requests: StaffRequest[]; admin: boolean }) {
  return (
    <>
      <LabOverviewPage requests={requests} />
      <Section
        title="Ресурсы лаборатории"
        load={admin ? adminSummary : curatorSummary}
      >
        {(summary) => {
          const counts = [
            { name: 'Модели', value: summary.models, href: '#/admin/models' },
            { name: 'Экземпляры', value: summary.units, href: '#/admin/units' },
            { name: 'Пользователи', value: summary.users, href: '#/admin/users' },
            { name: 'Места хранения', value: summary.locations, href: '#/admin/storage' },
          ]
          return (
            <>
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {counts.map((item) => (
                  <a
                    key={item.name}
                    href={item.href}
                    className="admin-record text-ink no-underline hover:border-accent"
                  >
                    <span>{item.name}</span>
                    <strong className="text-3xl">{item.value}</strong>
                  </a>
                ))}
              </div>
              <section className="admin-record">
                <h2>Требуют внимания</h2>
                <a href="#/requests">
                  На рассмотрении: {requests.filter((item) => item.status === 'pending').length}
                </a>
                <a href="#/requests">
                  Проверить возврат:{' '}
                  {requests.filter((item) => item.status === 'return_pending').length}
                </a>
                <a href="#/requests">
                  Просрочено: {requests.filter((item) => item.status === 'overdue').length}
                </a>
                <a href="#/admin/units">Неисправно или в ремонте: {summary.repairs}</a>
              </section>
              <p className="text-muted">
                {summary.online ? 'Сервер доступен' : 'Проверьте состояние сервера'}
              </p>
            </>
          )
        }}
      </Section>
    </>
  )
}
