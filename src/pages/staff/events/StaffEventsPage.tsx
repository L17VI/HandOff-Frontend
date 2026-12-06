import { useState } from 'react'
import { eventKindLabels, useLabEvents } from '../../../features/events'
import {
  countsAsEventBooking,
  type StaffRequest,
} from '../../../features/requests/model/staffRequest'
import { formatRequestPeriod } from '../../../features/requests'
import { Icon } from '../../../shared/ui/Icon'
import { AdminHeading } from '../../admin/ui/AdminHeading'
import { AdminTable } from '../../admin/ui/AdminTable'

export const staffEventsHref = '#/staff/events'

export function StaffEventsPage({ requests }: { requests: StaffRequest[] }) {
  const events = useLabEvents()
  const [today] = useState(() => new Intl.DateTimeFormat('sv-SE').format(new Date()))
  const [past, setPast] = useState(() => !events.some(({ range }) => range.end >= today))
  const visible = events
    .filter(({ range }) => range.end < today === past)
    .sort((a, b) =>
      past
        ? b.range.start.localeCompare(a.range.start)
        : a.range.start.localeCompare(b.range.start),
    )
  const plural = new Intl.PluralRules('ru')
  const kitLabel: Record<Intl.LDMLPluralRule, string> = {
    one: 'комплект',
    few: 'комплекта',
    many: 'комплектов',
    other: 'комплекта',
    zero: 'комплектов',
    two: 'комплекта',
  }

  return (
    <>
      <AdminHeading
        title="Мероприятия"
        description="Ведите календарь лаборатории и смотрите, какие комплекты забронировали."
      >
        <a
          className="admin-primary"
          href={`${staffEventsHref}/new`}
        >
          <Icon name="plus" /> Создать мероприятие
        </a>
      </AdminHeading>
      <fieldset className="admin-catalog-groups">
        <legend className="sr-only">Период мероприятий</legend>
        <label>
          <input
            type="radio"
            name="event-period"
            checked={!past}
            onChange={() => setPast(false)}
          />
          <span>Предстоящие</span>
        </label>
        <label>
          <input
            type="radio"
            name="event-period"
            checked={past}
            onChange={() => setPast(true)}
          />
          <span>Прошедшие</span>
        </label>
      </fieldset>
      {visible.length ? (
        <AdminTable
          label="Календарь мероприятий лаборатории"
          headings={['Мероприятие', 'Даты', 'Площадка', 'Брони']}
        >
          {visible.map((event) => {
            const count = requests.filter(
              (request) => request.eventId === event.id && countsAsEventBooking(request),
            ).length
            return (
              <tr
                key={event.id}
                role="row"
              >
                <th
                  scope="row"
                  role="rowheader"
                >
                  <div className="admin-equipment">
                    <div>
                      <strong>{event.name}</strong>
                      <small>{eventKindLabels[event.kind]}</small>
                    </div>
                  </div>
                </th>
                <td
                  role="cell"
                  data-label="Даты"
                >
                  {formatRequestPeriod(event.range)}
                </td>
                <td
                  role="cell"
                  data-label="Площадка"
                >
                  {event.venue}
                </td>
                <td
                  role="cell"
                  data-label="Брони"
                >
                  {count ? `${count} ${kitLabel[plural.select(count)]}` : 'Пока нет'}
                </td>
                <td role="cell">
                  <a
                    className="admin-card-link admin-row-action"
                    href={`${staffEventsHref}/${event.id}`}
                    aria-label={`Открыть мероприятие «${event.name}»`}
                  >
                    Открыть
                  </a>
                </td>
              </tr>
            )
          })}
        </AdminTable>
      ) : (
        <p className="admin-empty">
          {past ? 'Прошедших мероприятий пока нет.' : 'Предстоящих мероприятий пока нет.'}
        </p>
      )}
    </>
  )
}
