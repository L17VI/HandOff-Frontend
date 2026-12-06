import { Icon } from '../../../shared/ui/Icon'

export function AdminBackLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      className="admin-back-link"
      href={href}
    >
      <Icon name="arrow" />
      {label}
    </a>
  )
}
