import { Icon, type IconName } from '../../../shared/ui/Icon'

export function MetricContent({
  title,
  count,
  icon,
}: {
  title: string
  count: number
  icon: IconName
}) {
  return (
    <>
      <span className="admin-metric-heading">
        <Icon
          name={icon}
          className="admin-metric-symbol"
        />
        <span className="admin-metric-title">{title}</span>
      </span>
      <span className="admin-metric-footer">
        <span className="admin-metric-number">{count}</span>
        <span
          className="admin-metric-indicator"
          aria-hidden="true"
        >
          <Icon name="arrow" />
        </span>
      </span>
    </>
  )
}
