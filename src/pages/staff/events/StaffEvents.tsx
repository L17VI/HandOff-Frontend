import { ArchiveAction } from '../../admin/Archive'
import { Editor } from '../../admin/shared/Editor'
import { deleteEvent } from '../../../features/events'
import { useState, type FormEvent } from 'react'
import { type LabEvent, saveEvent, eventInput } from '../../../features/events'
import type { StaffRequest } from '../../../features/requests'
import { StaffEventPage } from './StaffEventPage'
import { StaffEventsPage } from './StaffEventsPage'
import { message } from '../../../shared/api/client'
import { Modal } from '../../../shared/ui/Modal'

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
  admin,
  refreshEvents,
  requests,
  eventId,
  events,
  canEdit,
  onSave,
}: {
  admin: boolean
  refreshEvents: () => void
  requests: StaffRequest[]
  eventId?: string
  events: LabEvent[]
  canEdit: boolean
  onSave: (item: LabEvent) => void
}) {
  function afterRemoval() {
    window.location.hash = '/staff/events'
    refreshEvents()
  }
  const item = events.find((event) => event.id === eventId)
  return (
    <div className="staff-page">
      {eventId ? (
        item ? (
          <StaffEventPage
            event={item}
            requests={requests}
          >
            {canEdit && (
              <EventEditor
                item={item}
                onSave={onSave}
              />
            )}
            {canEdit && (
              <div className="admin-actions">
                <ArchiveAction
                  kind="events"
                  id={item.id}
                  name={item.name}
                  onSaved={afterRemoval}
                />
                {admin && (
                  <Editor
                    title="Удалить мероприятие?"
                    trigger="Удалить"
                    submit="Удалить"
                    onSaved={afterRemoval}
                    save={() => deleteEvent(item.id)}
                  >
                    <p>
                      «{item.name}» будет удалено без возможности восстановления. Если есть заявки,
                      отправьте мероприятие в архив.
                    </p>
                  </Editor>
                )}
              </div>
            )}
          </StaffEventPage>
        ) : (
          <p role="alert">Мероприятие недоступно.</p>
        )
      ) : (
        <StaffEventsPage
          events={events}
          requests={requests}
        >
          {canEdit && <EventEditor onSave={onSave} />}
        </StaffEventsPage>
      )}
    </div>
  )
}
