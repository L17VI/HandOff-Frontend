import { useBusyDays } from '../model/useBusyDays'
import { useId, useRef, useState } from 'react'
import { Icon } from '../../../shared/ui/Icon'
import type { Equipment } from '../model/equipment'
import { addDays, formatDay, type DateRange } from '../model/availability'

interface AvailabilityCalendarProps {
  item: Equipment
  range: DateRange
  onChange: (range: DateRange) => void
}

const windowDays = 21
export function AvailabilityCalendar({ item, range, onChange }: AvailabilityCalendarProps) {
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const [firstDate, setFirstDate] = useState(() => {
    const date = range.start || range.end || today
    return addDays(date, -((new Date(date + 'T12:00Z').getUTCDay() + 6) % 7))
  })
  const { busyDays, failed, loading } = useBusyDays(
    item.id,
    firstDate,
    today,
    item.status === 'closed',
  )
  function isBusyDate(date: string) {
    return date < today || item.status === 'closed' || busyDays.has(date)
  }
  function hasBusyDay(period: DateRange) {
    return (
      isBusyDate(period.start) ||
      dates.some((date) => date >= period.start && date <= period.end && isBusyDate(date))
    )
  }
  const [selectionError, setSelectionError] = useState('')
  const guidanceId = useId()
  const daysRef = useRef<HTMLDivElement>(null)
  const dates = Array.from({ length: windowDays }, (_, index) => addDays(firstDate, index))
  const lastDate = dates[windowDays - 1]
  const firstMonth = formatDay(firstDate, { month: 'long' })
  const lastMonth = formatDay(lastDate, { month: 'long', year: 'numeric' }).replace(' г.', '')
  const title =
    firstDate.slice(0, 7) === lastDate.slice(0, 7) ? lastMonth : `${firstMonth} / ${lastMonth}`
  const selectedRange = range.start && range.end && !hasBusyDay(range)
  const awaitingEnd = range.start && !range.end && !isBusyDate(range.start)
  let guidance = 'Выберите день получения, затем день возврата.'
  if (item.status === 'closed') {
    guidance = 'Эта позиция сейчас закрыта для брони.'
  } else if (selectionError) {
    guidance = selectionError
  } else if (awaitingEnd) {
    guidance = `Получение ${formatDay(range.start)}. Выберите день возврата. Для брони на один день нажмите ту же дату ещё раз.`
  } else if (selectedRange) {
    const dates =
      range.start === range.end
        ? `Получение и возврат ${formatDay(range.start)}.`
        : `Получение ${formatDay(range.start)}, возврат ${formatDay(range.end)}.`
    guidance = `${dates} Чтобы изменить период, выберите день получения заново.`
  }

  function selectDate(date: string) {
    if (isBusyDate(date)) {
      return
    }

    if (awaitingEnd && date >= range.start) {
      const next = { start: range.start, end: date }
      if (hasBusyDay(next)) {
        setSelectionError(
          'Внутри периода есть занятые дни. Выберите более ранний возврат или сбросьте даты.',
        )
        return
      }
      onChange(next)
    } else {
      onChange({ start: date, end: '' })
    }
    setSelectionError('')
  }

  function reset() {
    onChange({ start: '', end: '' })
    setSelectionError('')
    daysRef.current?.querySelector<HTMLButtonElement>('.calendar-day:enabled')?.focus()
  }

  return (
    <div className="availability-calendar">
      <div className="calendar-toolbar">
        <h3 aria-live="polite">{title}</h3>
        <div className="calendar-navigation">
          <button
            type="button"
            aria-label="Предыдущие три недели"
            onClick={() => setFirstDate(addDays(firstDate, -windowDays))}
          >
            <Icon name="chevron" />
          </button>
          <button
            type="button"
            aria-label="Следующие три недели"
            onClick={() => setFirstDate(addDays(firstDate, windowDays))}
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
        role="group"
        aria-label="Даты получения и возврата"
        aria-describedby={guidanceId}
        ref={daysRef}
      >
        {dates.map((date) => {
          const busy = isBusyDate(date)
          const selected = selectedRange
            ? date >= range.start && date <= range.end
            : Boolean(awaitingEnd && date === range.start)
          const pickup = selected && date === range.start
          const returnDay = selected && date === range.end
          const choice =
            pickup && returnDay
              ? ', получение и возврат'
              : pickup
                ? ', получение'
                : returnDay
                  ? ', возврат'
                  : ''
          return (
            <button
              type="button"
              key={date}
              data-date={date}
              className={`calendar-day ${busy ? 'is-busy' : ''} ${selected ? 'is-selected' : ''}`}
              data-edge={pickup || returnDay || undefined}
              disabled={busy}
              aria-pressed={selected}
              aria-label={`${formatDay(date)}, ${busy ? (item.status === 'closed' ? 'недоступно' : 'занято') : 'свободно'}${choice}`}
              onClick={() => selectDate(date)}
            >
              <span>{Number(date.slice(-2))}</span>
              {(pickup || returnDay) && (
                <span
                  className={`calendar-boundary ${pickup ? 'calendar-boundary-pickup' : 'calendar-boundary-return'}`}
                  aria-hidden="true"
                >
                  <Icon name={pickup && returnDay ? 'return' : 'arrow'} />
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div className="calendar-options">
        <div className="calendar-legend">
          <span className="legend-free">Свободно</span>
          <span className="legend-busy">{item.status === 'closed' ? 'Недоступно' : 'Занято'}</span>
          <span className="legend-selected">Выбрано</span>
        </div>
        {item.status !== 'closed' && (range.start || range.end) && (
          <button
            type="button"
            className="calendar-reset"
            onClick={reset}
          >
            Сбросить даты
          </button>
        )}
      </div>
      <p
        className="calendar-guidance"
        id={guidanceId}
        role="status"
        data-error={Boolean(selectionError) || undefined}
      >
        {loading
          ? 'Проверяем свободные дни…'
          : failed
            ? 'Часть дней не удалось проверить. Выберите период для уточнения.'
            : guidance}
      </p>
    </div>
  )
}
