import {
  EquipmentImage,
  useEquipment,
  isRangeAvailable,
  type Equipment,
  type DateRange,
} from '../../equipment'
import { Icon } from '../../../shared/ui/Icon'

export function RequestDraft({
  quantities,
  onQuantity,
  availability,
  equipmentIds,
  range,
  onRemove,
}: {
  quantities?: Record<string, number>
  onQuantity: (id: string, count: number) => void
  availability: Equipment[]
  equipmentIds: string[]
  range: DateRange
  onRemove: (id: string) => void
}) {
  const catalog = useEquipment()
  return (
    <ul className="request-items">
      {equipmentIds.map((id) => {
        const item = catalog.find((equipment) => equipment.id === id)
        const canCheck = Boolean(range.start && range.end && range.end >= range.start)
        const checked = availability.find((entry) => entry.id === id)
        const unavailable = checked && canCheck && !isRangeAvailable(checked, range)
        return (
          item && (
            <li
              className="request-equipment"
              key={item.id}
            >
              <a
                href={`#/equipment/${item.id}`}
                tabIndex={-1}
                aria-hidden="true"
              >
                <EquipmentImage
                  src={item.image}
                  alt=""
                  width="80"
                  height="64"
                />
              </a>
              <div>
                <a
                  className="request-equipment-name"
                  href={`#/equipment/${item.id}`}
                >
                  {item.name}
                </a>
                <p>{item.location}</p>
                <label className="flex flex-wrap items-center gap-2 text-sm">
                  Количество
                  <input
                    aria-label={'Количество: ' + item.name}
                    className="min-h-11 w-18 rounded-xl border border-line bg-white px-2"
                    type="number"
                    min={1}
                    max={checked?.count}
                    value={quantities?.[id] === 0 ? '' : (quantities?.[id] ?? 1)}
                    onChange={(event) => onQuantity(id, Number(event.target.value))}
                  />
                  {checked && <span>из {checked.count}</span>}
                </label>
                {unavailable && (
                  <span className="item-unavailable">
                    <Icon name="info" />
                    Недоступно на эти даты
                  </span>
                )}
              </div>
              <button
                type="button"
                className="remove-equipment"
                aria-label={`Убрать ${item.name}`}
                onClick={() => onRemove(item.id)}
              >
                <Icon name="close" />
              </button>
            </li>
          )
        )
      })}
    </ul>
  )
}
