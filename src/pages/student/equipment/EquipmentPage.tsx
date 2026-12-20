import { EquipmentImage } from '../../../features/equipment'
import { useState } from 'react'
import {
  useAvailability,
  AvailabilityCalendar,
  formatPeriod,
  isRangeAvailable,
  type Equipment,
  type DateRange,
} from '../../../features/equipment'
import { Icon } from '../../../shared/ui/Icon'
import './equipment.css'

interface EquipmentPageProps {
  item: Equipment
  draftIds: string[]
  draftRange: DateRange
  bookingRange: DateRange
  onAdd: (equipmentId: string, range: DateRange, quantity?: number) => void
}

export function EquipmentPage({
  item,
  draftIds,
  draftRange,
  bookingRange,
  onAdd,
}: EquipmentPageProps) {
  const [range, setRange] = useState<DateRange>(bookingRange)
  const { items, pending, error } = useAvailability(range)
  const selected = items.find((entry) => entry.id === item.id)
  const available = Boolean(selected && isRangeAvailable(selected, range))

  const sameRange = draftRange.start === range.start && draftRange.end === range.end
  const inDraft = (id: string) => draftIds.includes(id) && sameRange
  const added = inDraft(item.id)
  const availabilityLabel =
    item.status === 'closed'
      ? 'Закрыто для брони'
      : !range.start
        ? 'Выберите дату получения'
        : !range.end
          ? 'Выберите дату возврата'
          : available
            ? 'Свободно на эти даты'
            : 'Занято на эти даты'
  const specs = [...item.specs, ['Где лежит', item.location]]
  return (
    <div className="equipment-page">
      <a
        className="back-link"
        href="#/"
      >
        <Icon name="arrow" />В каталог
      </a>
      <div className="equipment-page-title">
        <h1>{item.name}</h1>
        <p>{item.category}</p>
      </div>
      <div className="equipment-detail-grid">
        <div className="equipment-detail-left">
          <div className={`equipment-photo equipment-media-${item.id}`}>
            <span>Модель № {item.id}</span>
            <EquipmentImage
              src={item.image}
              alt={item.name}
              width="560"
              height="310"
            />
          </div>
          <section
            className="detail-panel specifications"
            aria-labelledby="specifications-title"
          >
            <h2 id="specifications-title">Характеристики</h2>
            <dl>
              {specs.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        <div className="equipment-detail-right">
          <section
            className="detail-panel availability-panel"
            aria-labelledby="availability-title"
          >
            <div className="availability-heading">
              <h2 id="availability-title">Доступность</h2>
              <span
                className={`availability-badge ${available ? 'is-available' : 'is-unavailable'}`}
                role="status"
              >
                {error || (pending ? 'Проверяем доступность…' : availabilityLabel)}
              </span>
            </div>
            <AvailabilityCalendar
              item={item}
              range={range}
              onChange={setRange}
            />
            <dl className="booking-summary">
              <div>
                <dt>Период</dt>
                <dd>{formatPeriod(range)}</dd>
              </div>
              <div>
                <dt>Доступно на эти даты</dt>
                <dd>{selected?.count ?? '—'}</dd>
              </div>
            </dl>
            <div className="booking-action">
              <button
                type="button"
                className="add-to-request"
                disabled={!available || added}
                onClick={() => onAdd(item.id, { ...range })}
              >
                <Icon name={added ? 'check' : 'plus'} />
                {added ? 'Добавлено в заявку' : 'Добавить в заявку'}
              </button>
              <p>
                {added ? 'Оборудование в черновике заявки.' : 'Бронь появится после одобрения.'}
              </p>
            </div>
            {draftIds.length > 0 && !sameRange && (
              <p className="range-change-notice">
                При добавлении выбранные даты применятся ко всему комплекту.
              </p>
            )}
            {draftIds.length > 0 && (
              <a
                className="checkout-link"
                href="#/requests/new"
              >
                Оформить заявку
                <Icon name="arrow" />
              </a>
            )}
          </section>
          {item.recommendations.map((hint) => {
            const recommended = items.find((entry) => entry.id === hint.modelId)
            if (!recommended) {
              return null
            }
            return (
              <section
                key={hint.id}
                className="detail-panel recommendation-panel"
                aria-label={recommended.name}
              >
                <h2>{hint.mandatory ? 'Понадобится для работы' : 'Может пригодиться'}</h2>
                <div className="recommendation-item">
                  <a
                    href={`#/equipment/${recommended.id}`}
                    aria-label={`Подробнее о ${recommended.name}`}
                  >
                    <EquipmentImage
                      src={recommended.image}
                      alt=""
                      width="80"
                      height="64"
                    />
                  </a>
                  <div>
                    <a
                      className="recommendation-name"
                      href={`#/equipment/${recommended.id}`}
                    >
                      {recommended.name}
                    </a>
                    <p>
                      {hint.quantity} шт. / {hint.note || recommended.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="add-accessory"
                    disabled={
                      !available || !isRangeAvailable(recommended, range) || inDraft(recommended.id)
                    }
                    onClick={() => onAdd(recommended.id, { ...range }, Number(hint.quantity))}
                  >
                    <Icon name={inDraft(recommended.id) ? 'check' : 'plus'} />
                    {inDraft(recommended.id) ? 'Добавлено' : 'Добавить'}
                  </button>
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}
