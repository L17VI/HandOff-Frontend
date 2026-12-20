import { useResource } from '../../../shared/api/useResource'
import { loadTasks } from '../../../features/equipment/api/inventory'
import { useRef, useState, type FormEvent } from 'react'
import {
  RequestDraft,
  validateRequest,
  type RequestDraftData,
  type RequestErrors,
} from '../../../features/requests'
import { useAvailability, formatPeriod } from '../../../features/equipment'
import type { LabEvent } from '../../../features/events'
import { Icon } from '../../../shared/ui/Icon'
import './requests.css'

interface NewRequestPageProps {
  trusted: boolean
  events: LabEvent[]
  draft: RequestDraftData
  onChange: (draft: RequestDraftData) => void
  onRemove: (id: string) => void
  onSubmit: () => Promise<RequestErrors>
}

export function NewRequestPage({
  trusted,
  events,
  draft,
  onChange,
  onRemove,
  onSubmit,
}: NewRequestPageProps) {
  const { items, pending, error } = useAvailability(draft.range)
  const taskTypes = useResource(loadTasks)
  const restricted = items.filter(
    (item) => draft.equipmentIds.includes(item.id) && item.tasks.length,
  )
  const tasks =
    restricted[0]?.tasks.filter((task) =>
      restricted.every((item) => item.tasks.some((t) => t.id === task.id)),
    ) ??
    taskTypes.data ??
    []
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<RequestErrors>({})
  const formRef = useRef<HTMLFormElement>(null)

  function updateDraft(patch: Partial<RequestDraftData>) {
    onChange({ ...draft, ...patch })
    setErrors((current) => {
      const next = { ...current }
      delete next.equipment
      if (patch.range) {
        delete next.start
        delete next.end
      }
      return next
    })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || pending || error) {
      return
    }
    const nextErrors = validateRequest(draft, items)
    if (restricted.length && !tasks.some((task) => task.id === draft.taskTypeId)) {
      nextErrors.equipment = 'Выберите подходящую задачу для всего комплекта.'
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      const field = nextErrors.start
        ? '#request-start'
        : nextErrors.end
          ? '#request-end'
          : '#request-equipment-summary'
      formRef.current?.querySelector<HTMLElement>(field)?.focus()
      return
    }
    setBusy(true)
    setErrors(await onSubmit())
    setBusy(false)
  }

  const firstEquipment = draft.equipmentIds[0]
  if (!firstEquipment) {
    return (
      <div className="requests-page">
        <a
          className="back-link"
          href="#/requests"
        >
          <Icon name="arrow" />
          Мои заявки
        </a>
        <div className="request-page-heading">
          <h1>Новая заявка</h1>
        </div>
        <div className="request-empty">
          <span className="empty-box">
            <Icon name="box" />
          </span>
          <h2>Сначала выберите оборудование</h2>
          <p>Добавьте технику из каталога, затем укажите даты и цель бронирования.</p>
          <a
            className="request-primary"
            href="#/"
          >
            Перейти в каталог
            <Icon name="arrow" />
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="requests-page">
      <a
        className="back-link"
        href={`#/equipment/${firstEquipment}`}
      >
        <Icon name="arrow" />К карточке оборудования
      </a>
      <div className="request-page-heading">
        <h1>Новая заявка</h1>
        <p>Проверьте комплект и укажите, когда и для чего он нужен.</p>
      </div>
      <form
        ref={formRef}
        className="new-request-grid"
        noValidate
        aria-labelledby="request-details-heading"
        onSubmit={submit}
      >
        <section
          className="request-panel request-fields"
          aria-labelledby="request-details-heading"
        >
          <h2 id="request-details-heading">Когда и для чего</h2>
          <p className="form-guidance">
            Укажите даты, место и цель бронирования. Мероприятие можно пропустить.
          </p>
          <fieldset className="request-date-fields">
            <legend className="sr-only">Период для всего комплекта</legend>
            <div className="request-field">
              <label htmlFor="request-start">Получение</label>
              <input
                id="request-start"
                name="start"
                type="date"
                required
                value={draft.range.start}
                aria-invalid={Boolean(errors.start)}
                aria-describedby={errors.start ? 'request-start-error' : 'request-period-help'}
                onChange={(event) =>
                  updateDraft({ range: { ...draft.range, start: event.target.value } })
                }
              />
              {errors.start && (
                <p
                  className="field-error"
                  id="request-start-error"
                >
                  {errors.start}
                </p>
              )}
            </div>
            <div className="request-field">
              <label htmlFor="request-end">Возврат</label>
              <input
                id="request-end"
                name="end"
                type="date"
                required
                min={draft.range.start || undefined}
                value={draft.range.end}
                aria-invalid={Boolean(errors.end)}
                aria-describedby={errors.end ? 'request-end-error' : 'request-period-help'}
                onChange={(event) =>
                  updateDraft({ range: { ...draft.range, end: event.target.value } })
                }
              />
              {errors.end && (
                <p
                  className="field-error"
                  id="request-end-error"
                >
                  {errors.end}
                </p>
              )}
            </div>
          </fieldset>
          <p
            className="field-help"
            id="request-period-help"
          >
            Один период для всего оборудования в заявке.
          </p>
          <div className="request-field">
            {taskTypes.error && <p role="alert">{taskTypes.error}</p>}
            {(restricted.length > 0 || tasks.length > 0) && (
              <label>
                Тип задачи
                <select
                  value={draft.taskTypeId ?? ''}
                  onChange={(event) => updateDraft({ taskTypeId: event.target.value })}
                >
                  <option value="">
                    {!restricted.length
                      ? 'Без указания задачи'
                      : tasks.length
                        ? 'Выберите задачу'
                        : 'У оборудования нет общей задачи'}
                  </option>
                  {tasks.map((task) => (
                    <option
                      key={task.id}
                      value={task.id}
                    >
                      {task.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label htmlFor="request-event">Мероприятие</label>
            <div className="request-select">
              <select
                id="request-event"
                name="eventId"
                value={draft.eventId}
                onChange={(event) => updateDraft({ eventId: event.target.value })}
              >
                <option value="">Без мероприятия</option>
                {events.map((event) => (
                  <option
                    key={event.id}
                    value={event.id}
                  >
                    {event.name}
                  </option>
                ))}
              </select>
              <Icon name="chevron" />
            </div>
          </div>
          <div className="request-field">
            <label htmlFor="usage-type">Площадка</label>
            <div className="request-select">
              <select
                id="usage-type"
                value={draft.usageLocationType ?? 'OTHER'}
                onChange={(event) => {
                  const value = event.target.value
                  if (
                    value === 'UNIVERSITY_BUILDING' ||
                    value === 'EXTERNAL_VENUE' ||
                    value === 'OTHER'
                  ) {
                    updateDraft({ usageLocationType: value })
                  }
                }}
              >
                <option value="OTHER">Другое место</option>
                <option value="UNIVERSITY_BUILDING">В университете</option>
                <option value="EXTERNAL_VENUE">На внешней площадке</option>
              </select>
              <Icon name="chevron" />
            </div>
          </div>
          <div className="request-field">
            <label htmlFor="request-location">Где будете использовать оборудование?</label>
            <input
              id="request-location"
              name="location"
              required
              type="text"
              value={draft.location}
              maxLength={200}
              placeholder="Например, мастерская или аудитория"
              onChange={(event) => updateDraft({ location: event.target.value })}
            />
          </div>
          <div className="request-field">
            <label htmlFor="request-comment">Для чего нужна техника?</label>
            <textarea
              id="request-comment"
              name="comment"
              required
              rows={4}
              maxLength={1000}
              value={draft.comment}
              placeholder="Что куратору нужно знать о вашем проекте?"
              onChange={(event) => updateDraft({ comment: event.target.value })}
            />
            <p className="field-help">
              Можно уточнить задачу, время получения или особенности монтажа.
            </p>
          </div>
        </section>
        <section
          className="request-panel request-summary"
          id="request-equipment-summary"
          tabIndex={-1}
          aria-labelledby="request-items-heading"
        >
          <div className="request-panel-heading">
            <h2 id="request-items-heading">В заявке</h2>
            <span className="request-item-count">
              {draft.equipmentIds.length} {draft.equipmentIds.length === 1 ? 'предмет' : 'предмета'}
            </span>
          </div>
          <RequestDraft
            availability={items}
            quantities={draft.quantities}
            onQuantity={(id, count) =>
              updateDraft({ quantities: { ...draft.quantities, [id]: count } })
            }
            equipmentIds={draft.equipmentIds}
            range={draft.range}
            onRemove={(id) => {
              onRemove(id)
              setErrors({})
            }}
          />
          {(error || pending) && <p role="status">{error || 'Проверяем доступность…'}</p>}
          {errors.equipment && (
            <p
              className="field-error equipment-error"
              id="request-equipment-error"
              tabIndex={-1}
              role="alert"
            >
              {errors.equipment}
            </p>
          )}
          {draft.range.start && draft.range.end && draft.range.end >= draft.range.start && (
            <div className="request-period-preview">
              <Icon name="calendar" />
              <span>{formatPeriod(draft.range)}</span>
              <span>для всего комплекта</span>
            </div>
          )}
          <div className="approval-notice">
            <Icon name="info" />
            <div>
              <h3>{trusted ? 'Как появится бронь' : 'Сначала нужно одобрение'}</h3>
              <p>
                {trusted
                  ? 'Если техника свободна и условия выполнены, заявка одобрится автоматически. В остальных случаях её рассмотрит куратор.'
                  : 'Пока куратор рассматривает заявку, техника остаётся доступной другим студентам.'}
              </p>
            </div>
          </div>
          <div className="request-actions">
            <button
              type="submit"
              disabled={busy || pending || Boolean(error)}
              className="request-primary"
            >
              <Icon name="arrow" />
              Отправить заявку
            </button>
            <a
              href="#/"
              className="request-secondary"
            >
              Продолжить выбор
            </a>
          </div>
        </section>
      </form>
    </div>
  )
}
