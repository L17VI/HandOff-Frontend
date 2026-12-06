import { requestStatusLabels } from '../../features/requests'
import type { FormEvent } from 'react'
import { canCloseBooking, type InventoryItem } from '../../features/equipment/model/inventory'
import type { OverviewRequest } from '../../features/lab-overview/overviewMocks'
import { Icon } from '../../shared/ui/Icon'
import { AdminBackLink } from './ui/AdminBackLink'
import { AdminHeading } from './ui/AdminHeading'
import { clearFieldError, readFormFields, reportFieldError } from './ui/adminForm'

export function CloseBookingPage({
  item,
  requests,
  onCloseBooking,
}: {
  item?: InventoryItem
  requests: OverviewRequest[]
  onCloseBooking: (item: InventoryItem, reason: string) => void
}) {
  const title = 'Закрыть оборудование для брони'
  const cardHref = item ? `#/admin/catalog/${encodeURIComponent(item.id)}` : '#/admin/catalog'

  if (!item || !canCloseBooking(item)) {
    return (
      <>
        <AdminBackLink
          href={cardHref}
          label={item ? 'К карточке оборудования' : 'В каталог'}
        />
        <AdminHeading
          title={title}
          description={item ? 'Эта позиция уже недоступна для брони.' : 'Оборудование не найдено.'}
        />
      </>
    )
  }

  return (
    <ClosureForm
      item={item}
      requests={requests}
      cardHref={cardHref}
      onCloseBooking={onCloseBooking}
    />
  )
}

function ClosureForm({
  item,
  requests,
  cardHref,
  onCloseBooking,
}: {
  item: InventoryItem
  requests: OverviewRequest[]
  cardHref: string
  onCloseBooking: (item: InventoryItem, reason: string) => void
}) {
  const active = requests.filter(
    (request) =>
      request.equipmentIds.includes(item.id) &&
      ['pending', 'approved', 'issued', 'return_pending'].includes(request.status),
  )

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const reason = readFormFields(form)('reason')
    if (!reason) {
      reportFieldError(form, 'reason', 'Укажите причину закрытия.')
      return
    }

    onCloseBooking(item, reason)
  }

  return (
    <>
      <AdminBackLink
        href="#/admin/catalog"
        label="В каталог"
      />
      <AdminHeading
        title="Закрыть оборудование для брони"
        description="Позиция останется в каталоге. Бронь можно будет снова открыть из карточки."
      />
      <div className="admin-narrow-page">
        <form
          className="admin-panel admin-page-form"
          method="post"
          aria-labelledby="closure-equipment"
          onSubmit={save}
          onInput={(event) => clearFieldError(event.target)}
        >
          <div>
            <h2 id="closure-equipment">{item.name}</h2>
            <p className="admin-form-help">Инвентарный № {item.id}</p>
          </div>
          <label>
            Причина
            <textarea
              name="reason"
              rows={3}
              required
              maxLength={500}
              placeholder="Например, проверяем разъём HDMI после возврата"
            />
          </label>
          {active.length > 0 && (
            <aside className="admin-info admin-info-warning">
              <Icon name="info" />
              <div>
                <strong>Проверьте активные заявки</strong>
                <p>Эти заявки сохранятся. Если выдачу нужно перенести, свяжитесь с заявителем.</p>
                <ul>
                  {active.map((request) => (
                    <li key={request.id}>
                      № {request.id}, {request.requester},{' '}
                      {request.status === 'dispute'
                        ? 'Спор по возврату'
                        : requestStatusLabels[request.status]}
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}
          <div className="admin-form-actions">
            <button
              type="submit"
              className="admin-primary admin-close-booking"
            >
              Закрыть для брони
            </button>
            <a
              className="admin-secondary"
              href={cardHref}
            >
              Отмена
            </a>
          </div>
        </form>
      </div>
    </>
  )
}
