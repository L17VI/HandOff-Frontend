import { useState, type FormEvent } from 'react'
import { type LabEvent, saveEvent, eventInput, eventHours } from '../../../features/events'
import { formatRequestPeriod } from '../../../features/requests'
import { message } from '../../../shared/api/client'
import { Modal } from '../../../shared/ui/Modal'
import { PageHeading } from '../../../shared/ui/PageHeading'

function EventEditor({ item, onSave }: { item?: LabEvent; onSave: (value: LabEvent) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) {
      return
    }
    const form = event.currentTarget
    setBusy(true)
    try {
      const saved = await saveEvent(new FormData(form), item)
      form.closest('dialog')?.close()
      onSave(saved)
    } catch (reason) {
      setError(message(reason))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      title={item ? 'Изменить мероприятие' : 'Новое мероприятие'}
      trigger={item ? 'Изменить' : 'Добавить мероприятие'}
      triggerClassName={item ? 'request-secondary' : 'request-primary'}
      onClose={() => {
        setRevision((value) => value + 1)
        setError('')
      }}
    >
      <form
        key={revision}
        className="staff-form"
        onSubmit={submit}
      >
        <label>
          Название
          <input
            name="title"
            defaultValue={item?.name}
            maxLength={255}
            required
          />
        </label>
        <label>
          Тип
          <select
            name="eventType"
            defaultValue={item?.kind === 'external' ? 'EXTERNAL' : 'INTERNAL'}
          >
            <option value="INTERNAL">Внутреннее</option>
            <option value="EXTERNAL">Внешнее</option>
          </select>
        </label>
        <label>
          Площадка
          <input
            name="venue"
            defaultValue={item?.venue}
            maxLength={255}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            Начало, UTC
            <input
              type="datetime-local"
              name="startDate"
              defaultValue={item ? eventInput(item.startTime) : undefined}
              required
            />
          </label>
          <label>
            Окончание, UTC
            <input
              type="datetime-local"
              name="endDate"
              defaultValue={item ? eventInput(item.endTime) : undefined}
              required
            />
          </label>
        </div>
        <label>
          Описание
          <textarea
            name="description"
            rows={3}
            defaultValue={item?.description}
          />
        </label>
        {error && (
          <p
            role="alert"
            className="field-error"
          >
            {error}
          </p>
        )}
        <button
          type="submit"
          className="request-primary"
          disabled={busy}
        >
          {busy ? 'Сохраняем…' : 'Сохранить'}
        </button>
      </form>
    </Modal>
  )
}
export function StaffEvents({
  events,
  canEdit,
  onSave,
}: {
  events: LabEvent[]
  canEdit: boolean
  onSave: (item: LabEvent) => void
}) {
  return (
    <div className="staff-page">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeading
          title="Мероприятия"
          description="Даты и площадки для бронирования техники."
        />
        {canEdit && <EventEditor onSave={onSave} />}
      </div>
      {!events.length && <p>Мероприятий пока нет.</p>}
      {events.map((item) => (
        <section
          className="request-panel flex flex-wrap items-start justify-between gap-4"
          key={item.id}
        >
          <div className="grid min-w-0 gap-2">
            <h2>{item.name}</h2>
            <p>
              {formatRequestPeriod(item.range)}, {eventHours(item)} /{' '}
              {item.kind === 'internal' ? 'Внутреннее' : 'Внешнее'}
            </p>
            <p>{item.venue}</p>
            <p>{item.description}</p>
          </div>
          {canEdit && (
            <EventEditor
              item={item}
              onSave={onSave}
            />
          )}
        </section>
      ))}
    </div>
  )
}
