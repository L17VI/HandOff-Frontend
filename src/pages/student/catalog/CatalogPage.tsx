import { useState } from 'react'
import {
  useAvailability,
  useEquipment,
  type DateRange,
  filterEquipment,
  EquipmentCard,
  type Category,
} from '../../../features/equipment'
import { Icon } from '../../../shared/ui/Icon'
import { Modal } from '../../../shared/ui/Modal'
import catalogIllustration from '../../../shared/assets/illustrations/catalog.svg'
import type { LabEvent } from '../../../features/events'

interface CatalogPageProps {
  event?: LabEvent
  range: DateRange
  onRange: (range: DateRange) => void
}

const dateFormatter = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long' })

function formatDate(date: string) {
  return dateFormatter.format(new Date(`${date}T12:00:00`))
}

function getDateLabel(start: string, end: string) {
  if (!start || !end) {
    return 'Выбрать даты'
  }

  if (start.slice(0, 7) === end.slice(0, 7)) {
    return `${Number(start.slice(-2))}–${formatDate(end)}`
  }

  return `${formatDate(start)} – ${formatDate(end)}`
}

export function CatalogPage({ event, range, onRange }: CatalogPageProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category>('Все')
  const [sector, setSector] = useState('')
  const [sort, setSort] = useState('available')
  const { start: startDate, end: endDate } = range
  const setStartDate = (start: string) => onRange({ ...range, start })
  const setEndDate = (end: string) => onRange({ ...range, end })
  const catalog = useEquipment()
  const categories = ['Все', ...new Set(catalog.map((item) => item.category))]
  const sectors = [...new Set(catalog.flatMap((item) => item.sectors))]
  const { items: available, error, pending } = useAvailability(range)
  const items = filterEquipment(available, query, category, sector, sort)
  const dateLabel = getDateLabel(startDate, endDate)

  function clearFilters() {
    setQuery('')
    setCategory('Все')
    setSector('')
    setSort('available')
    onRange({ start: '', end: '' })
  }

  return (
    <>
      <section
        className="catalog-intro"
        aria-labelledby="catalog-title"
      >
        <div>
          <h1 id="catalog-title">Каталог оборудования</h1>
          <p>Найдите нужную вещь и проверьте, свободна ли она на ваши даты.</p>
        </div>
        <img
          className="catalog-illustration"
          src={catalogIllustration}
          alt=""
          width="144"
          height="120"
        />
      </section>
      {event && (
        <aside className="catalog-event-context">
          <Icon name="calendar" />
          <div>
            <strong>{event.name}</strong>
            <p>Мероприятие и его даты добавлены в черновик заявки.</p>
          </div>
          <a href="#/events">Выбрать другое событие</a>
        </aside>
      )}
      <section
        className="catalog-filters"
        aria-label="Фильтры оборудования"
      >
        <div className="filter-row">
          <label className="search-control">
            <Icon name="search" />
            <span className="sr-only">Поиск по названию, разъёму или задаче</span>
            <input
              type="search"
              placeholder="Поиск по названию, разъёму или задаче"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label className="select-control">
            <Icon name="pin" />
            <span className="sr-only">Место хранения</span>
            <select
              value={sector}
              onChange={(event) => setSector(event.target.value)}
            >
              <option value="">Все места хранения</option>
              {sectors.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <Icon name="chevron" />
          </label>
          <Modal
            title="Даты бронирования"
            trigger={
              <>
                <Icon name="sliders" />
                <span>{dateLabel}</span>
                <Icon name="chevron" />
              </>
            }
            triggerClassName="date-control"
          >
            <p className="muted">Выберите даты получения и возврата.</p>
            <div className="date-fields">
              <label>
                Получение
                <input
                  type="date"
                  value={startDate}
                  max={endDate || undefined}
                  onChange={(event) => setStartDate(event.target.value)}
                />
              </label>
              <label>
                Возврат
                <input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </label>
            </div>
            <p className="muted">Выдачу и возврат согласует куратор.</p>
            <form method="dialog">
              <button className="primary-button">Готово</button>
            </form>
          </Modal>
          <button
            type="button"
            className="clear-button"
            onClick={clearFilters}
          >
            Очистить
          </button>
        </div>
        <div
          className="category-list"
          aria-label="Категории"
        >
          {categories.map((name) => (
            <button
              key={name}
              type="button"
              className={`category-button ${category === name ? 'is-selected' : ''}`}
              aria-pressed={category === name}
              onClick={() => setCategory(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </section>
      <section
        className="equipment-section"
        aria-labelledby="equipment-heading"
      >
        <div className="equipment-heading">
          <h2 id="equipment-heading">Оборудование</h2>
          <label className="sort-control">
            <span className="sr-only">Сортировка оборудования</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="available">Сначала доступное</option>
              <option value="name">По названию</option>
            </select>
            <Icon name="chevron" />
          </label>
        </div>
        <span
          className="sr-only"
          role="status"
        >
          Найдено: {items.length}
        </span>
        {pending || error ? (
          <p role="status">{error || 'Проверяем доступность…'}</p>
        ) : items.length ? (
          <div className="equipment-grid">
            {items.map((item) => (
              <EquipmentCard
                key={item.id}
                item={item}
              />
            ))}
          </div>
        ) : (
          <div className="catalog-empty">
            <Icon name="search" />
            <h3>Ничего не нашлось</h3>
            <p>Попробуйте другое название или сбросьте фильтры.</p>
            <button
              className="clear-button"
              onClick={clearFilters}
            >
              Сбросить фильтры
            </button>
          </div>
        )}
      </section>
    </>
  )
}
