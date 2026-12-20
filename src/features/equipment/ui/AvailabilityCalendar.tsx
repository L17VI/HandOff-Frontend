import { useBusyDays } from '../model/useBusyDays'
import { useState } from 'react'
import { Icon } from '../../../shared/ui/Icon'
import type { Equipment } from '../model/equipment'
import { addDays, formatDay, type DateRange } from '../model/availability'

interface AvailabilityCalendarProps {
  item: Equipment
  range: DateRange
  onChange: (range: DateRange) => void
}

export function AvailabilityCalendar({ item, range, onChange }: AvailabilityCalendarProps) {
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const [firstDate, setFirstDate] = useState(() =>
    addDays(
      range.start || today,
      -((new Date((range.start || today) + 'T12:00Z').getUTCDay() + 6) % 7),
    ),
  )
  const dates = Array.from({ length: 21 }, (_, index) => addDays(firstDate, index))
  const { busyDays, failed, loading } = useBusyDays(
    item.id,
    firstDate,
    today,
    item.status === 'closed',
  )
  const firstMonth = formatDay(firstDate, { month: 'long' })
  const lastMonth = formatDay(dates[20], { month: 'long', year: 'numeric' }).replace(' г.', '')
  const title =
    firstDate.slice(0, 7) === dates[20].slice(0, 7) ? lastMonth : `${firstMonth} / ${lastMonth}`

  function selectDate(date: string) {
    if (range.end || date < range.start) {
      onChange({ start: date, end: '' })
    } else {
      onChange({ start: range.start, end: date })
    }
  }

  return (
    <div className="availability-calendar">
      <div className="calendar-toolbar">
        <h3 aria-live="polite">{title}</h3>
        <div className="calendar-navigation">
          <button
            type="button"
            aria-label="Предыдущие три недели"
            onClick={() => setFirstDate(addDays(firstDate, -21))}
          >
            <Icon name="chevron" />
          </button>
          <button
            type="button"
            aria-label="Следующие три недели"
            onClick={() => setFirstDate(addDays(firstDate, 21))}
          >
            <Icon name="chevron" />
          </button>
        </div>
      </div>
      <div
        className="calendar-weekdays"
        aria-hidden="true"
      >
        {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div
        className="calendar-days"
        aria-label="Даты получения и возврата"
      >
        {dates.map((date) => {
          const busy = item.status === 'closed' || date < today || busyDays.has(date)
          const selected = date >= range.start && date <= (range.end || range.start)
          return (
            <button
              type="button"
              key={date}
              data-date={date}
              className={`calendar-day ${busy ? 'is-busy' : ''} ${selected ? 'is-selected' : ''}`}
              aria-pressed={selected}
              aria-label={`${formatDay(date)}, ${busy ? 'недоступно' : 'выбрать'}${selected ? ', выбрано' : ''}`}
              disabled={busy}
              onClick={() => selectDate(date)}
            >
              {Number(date.slice(-2))}
            </button>
          )
        })}
      </div>
      <p
        role="status"
        className="text-sm text-muted"
      >
        {failed
          ? 'Часть дат не удалось проверить. Выберите период для уточнения.'
          : loading
            ? 'Проверяем свободные дни…'
            : ''}
      </p>
      <div className="calendar-legend">
        <span className="legend-selected">Выбрано</span>
        <span className="legend-busy">Недоступно</span>
      </div>
      <p
        className="sr-only"
        aria-live="polite"
      >
        {!range.start
          ? 'Выберите дату получения'
          : range.end
            ? `Выбрано с ${formatDay(range.start)} по ${formatDay(range.end)}`
            : 'Выберите дату возврата'}
      </p>
    </div>
  )
}
