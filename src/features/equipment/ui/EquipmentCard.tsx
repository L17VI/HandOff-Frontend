import { EquipmentImage } from './EquipmentImage'
import { useId } from 'react'
import { Icon } from '../../../shared/ui/Icon'
import { statusLabels, type Equipment } from '../model/equipment'

export function EquipmentCard({ item }: { item: Equipment }) {
  const titleId = useId()
  const statusId = useId()

  return (
    <a
      className="equipment-card-link"
      href={`#/equipment/${encodeURIComponent(item.id)}`}
      aria-labelledby={titleId}
      aria-describedby={statusId}
    >
      <article className="equipment-card">
        <div className={`equipment-media equipment-media-${item.id}`}>
          <span
            id={statusId}
            className={`status status-${item.status}`}
          >
            {statusLabels[item.status]}
          </span>
          <EquipmentImage
            src={item.image}
            alt=""
            width="560"
            height="310"
          />
        </div>
        <div className="equipment-info">
          <span className="inventory-number">№ {item.id}</span>
          <h3 id={titleId}>{item.name}</h3>
          <p className="equipment-description">{item.description}</p>
          <p className="equipment-location">
            <Icon name="pin" />
            <span>{item.location}</span>
          </p>
        </div>
      </article>
    </a>
  )
}
