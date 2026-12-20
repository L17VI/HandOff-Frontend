import { staffStatus } from './status'
import { useState } from 'react'
import { formatRequestPeriod, type StaffRequest } from '../../../features/requests'
import { PageHeading } from '../../../shared/ui/PageHeading'
import { ReviewPage } from './ReviewPage'

const filters = [
  ['all', 'Все'],
  ['pending', 'На рассмотрении'],
  ['approved', 'К выдаче'],
  ['issued', 'Выдано'],
  ['extension', 'Продления'],
  ['return_pending', 'Возвраты'],
  ['dispute', 'Споры'],
  ['closed', 'Завершённые'],
]
function matches(request: StaffRequest, filter: string) {
  if (filter === 'all') {
    return true
  }
  if (filter === 'extension') {
    return Boolean(request.extension)
  }
  if (filter === 'issued') {
    return ['issued', 'overdue'].includes(request.status)
  }
  if (filter === 'closed') {
    return ['resolved', 'expired', 'cancelled', 'returned', 'rejected'].includes(request.status)
  }
  return request.status === filter
}
interface QueueProps {
  requests: StaffRequest[]
  loading: boolean
  admin: boolean
  requestId?: string
  refresh: () => void
  update: (request: StaffRequest) => void
}
export function QueuePage({ requests, requestId, loading, admin, refresh, update }: QueueProps) {
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [eventId, setEventId] = useState('')
  const [modelId, setModelId] = useState('')
  const [task, setTask] = useState('')
  const events = new Map(requests.map((item) => [item.eventId || 'none', item.eventName]))
  const models = new Map(
    requests.flatMap((item) => item.items).map((model) => [model.id, model.name]),
  )
  const tasks = [...new Set(requests.map((item) => item.taskName))]
  const selected = requests.find((item) => item.id === requestId)
  if (requestId) {
    return selected ? (
      <ReviewPage
        key={selected.id}
        request={selected}
        requests={requests}
        admin={admin}
        onUpdate={update}
      />
    ) : (
      <div className="staff-page">
        <a href="#/requests">Все заявки</a>
        <p role="status">{loading ? 'Загружаем заявку…' : 'Заявка не найдена или недоступна.'}</p>
      </div>
    )
  }
  const needle = search.trim().toLowerCase()
  const filtered = requests.filter(
    (item) =>
      (!from || !to || from <= to) &&
      (!from || item.range.end >= from) &&
      (!to || item.range.start <= to) &&
      (!eventId || (item.eventId || 'none') === eventId) &&
      (!task || item.taskName === task) &&
      (!modelId || item.items.some((model) => model.id === modelId)) &&
      [
        item.id,
        item.applicant,
        ...item.units.map((unit) => unit.number),
        item.eventName,
        ...item.items.map((model) => model.name),
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle),
  )
  const visible = filtered.filter((item) => matches(item, filter))
  return (
    <div className="staff-page">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeading
          title="Заявки"
          description="Проверяйте комплекты, согласовывайте сроки и отмечайте выдачу."
        />
        <button
          type="button"
          className="request-secondary"
          disabled={loading}
          onClick={refresh}
        >
          {loading ? 'Загружаем…' : 'Обновить'}
        </button>
      </div>
      <div className="staff-form">
        <label>
          <span className="sr-only">Поиск по заявкам</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Номер, имя, техника или мероприятие"
          />
        </label>
      </div>
      <details>
        <summary className="cursor-pointer">
          Фильтры по датам, мероприятию, задаче и технике
        </summary>
        <div className="staff-form mt-3 sm:grid-cols-2 lg:grid-cols-3">
          <label>
            С даты
            <input
              type="date"
              value={from}
              max={to}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            По дату
            <input
              type="date"
              value={to}
              min={from}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
          <label>
            Мероприятие
            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
            >
              <option value="">Все</option>
              {[...events].map(([id, name]) => (
                <option
                  key={id}
                  value={id}
                >
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Тип задачи
            <select
              value={task}
              onChange={(e) => setTask(e.target.value)}
            >
              <option value="">Все</option>
              {tasks.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Модель
            <select
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
            >
              <option value="">Все</option>
              {[...models].map(([id, name]) => (
                <option
                  key={id}
                  value={id}
                >
                  {name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="request-secondary self-end"
            onClick={() => {
              setFrom('')
              setTo('')
              setTask('')
              setModelId('')
              setEventId('')
              setFilter('all')
              setSearch('')
            }}
          >
            Сбросить фильтры
          </button>
        </div>
        {from && to && from > to && <p role="alert">Конец периода раньше начала.</p>}
      </details>
      <div
        role="group"
        aria-label="Статус заявки"
        className="flex flex-wrap gap-2"
      >
        {filters.map(([id, label]) => (
          <button
            type="button"
            className="staff-filter"
            key={id}
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
          >
            {label} <span>{filtered.filter((item) => matches(item, id)).length}</span>
          </button>
        ))}
      </div>
      <ul
        className="divide-y divide-line border-y border-line"
        aria-busy={loading}
      >
        {visible.map((item) => (
          <li key={item.id}>
            <a
              className="staff-row"
              href={'#/requests/' + item.id}
            >
              <div>
                <strong>
                  № {item.id} / {item.applicant}
                </strong>
                <p>{item.eventName}</p>
              </div>
              <div>
                <strong>{item.items.map((model) => model.name).join(', ')}</strong>
                <p>{formatRequestPeriod(item.range)}</p>
              </div>
              <span className={'request-status status-' + item.status}>{staffStatus(item)}</span>
            </a>
          </li>
        ))}
      </ul>
      {!loading && !visible.length && (
        <p role="status">
          {requests.length ? 'По вашему запросу ничего не найдено.' : 'Заявок пока нет.'}
        </p>
      )}
    </div>
  )
}
