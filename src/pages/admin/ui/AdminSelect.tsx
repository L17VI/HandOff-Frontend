import type { ComponentProps } from 'react'
import { Icon } from '../../../shared/ui/Icon'

export function AdminSelect({ children, ...props }: ComponentProps<'select'>) {
  return (
    <span className="admin-select">
      <select {...props}>{children}</select>
      <Icon name="chevron" />
    </span>
  )
}
