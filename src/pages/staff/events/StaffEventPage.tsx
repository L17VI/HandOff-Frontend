import type { ReactNode } from 'react'
import { eventKindLabels, type LabEvent } from '../../../features/events'
import { formatRequestPeriod, type StaffRequest } from '../../../features/requests'
import { eventHours } from '../../../features/events'
import { staffStatus } from '../requests/status'
import { AdminBackLink } from '../../admin/ui/AdminBackLink'
import { AdminHeading } from '../../admin/ui/AdminHeading'

import { AdminTable } from '../../admin/ui/AdminTable'
const staffRequestsHref = '#/requests'
import { staffEventsHref } from './StaffEventsPage'

export function StaffEventPage({
  event,
  requests,
  children,
}: {
  event: LabEvent
  requests: StaffRequest[]
  children: ReactNode
}) {
  const related = requests.filter((request) => request.eventId === event.id)
  return (
    <>
      <AdminBackLink
        href={staffEventsHref}
        label="К мероприятиям"
      />
      <AdminHeading
        title={event.name}
        description={`${formatRequestPeriod(event.range)}, ${eventHours(event)}, ${event.venue}`}
      >
        <span className="admin-badge">{eventKindLabels[event.kind]}</span>
      </AdminHeading>
      <p>{event.description}</p>
      {children}
      <section className="admin-panel staff-request-panel">
        <h2>Заявки на оборудование</h2>
        {related.length ? (
          <AdminTable
            label="Заявки на мероприятие"
            headings={['Заявка', 'Студент', 'Даты', 'Статус']}
          >
            {related.map((request) => (
              <tr
                key={request.id}
                role="row"
              >
                <th
                  scope="row"
                  role="rowheader"
                >
                  <div className="admin-equipment">
                    <div>
                      <strong>№ {request.id}</strong>
                      <small>{request.items.map((item) => item.name).join(', ')}</small>
                    </div>
                  </div>
                </th>
                <td
                  role="cell"
                  data-label="Студент"
                >
                  {request.applicant}
                </td>
                <td
                  role="cell"
                  data-label="Даты"
                >
                  {formatRequestPeriod(request.range)}
                </td>
                <td
                  role="cell"
                  data-label="Статус"
                >
                  <span className="admin-badge">{staffStatus(request)}</span>
                </td>
                <td role="cell">
                  <a
                    className="admin-card-link admin-row-action"
                    href={`${staffRequestsHref}/${request.id}`}
                    aria-label={`Открыть заявку № ${request.id}`}
                  >
                    Открыть
                  </a>
                </td>
              </tr>
            ))}
          </AdminTable>
        ) : (
          <p className="admin-form-help">Заявок на это мероприятие пока нет.</p>
        )}
      </section>
    </>
  )
}
