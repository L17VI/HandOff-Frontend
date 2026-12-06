import { Icon } from '../../../shared/ui/Icon'

export function StaffDecisionResult({
  kind,
  description,
  href,
  action,
}: {
  kind: 'approved' | 'dispute'
  description: string
  href: string
  action: string
}) {
  const approved = kind === 'approved'
  return (
    <section
      className="admin-panel staff-decision-result"
      data-result={kind}
      id="staff-decision-result"
      tabIndex={-1}
      aria-labelledby="staff-decision-result-title"
      aria-describedby="staff-decision-result-description"
    >
      <div className="staff-decision-result-copy">
        <Icon name={approved ? 'check' : 'info'} />
        <div>
          <h2 id="staff-decision-result-title">
            {approved ? 'Заявка одобрена' : 'Спор зафиксирован'}
          </h2>
          <p id="staff-decision-result-description">{description}</p>
        </div>
      </div>
      <a
        className="admin-secondary"
        href={href}
      >
        {action}
      </a>
    </section>
  )
}
