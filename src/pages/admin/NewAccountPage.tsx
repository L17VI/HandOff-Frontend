import type { Account } from '../../features/users/model/account'
import { AccountForm } from './AccountForm'
import { AdminBackLink } from './ui/AdminBackLink'
import { AdminHeading } from './ui/AdminHeading'

export function NewAccountPage({
  accounts,
  onSave,
}: {
  accounts: Account[]
  onSave: (account: Account) => void
}) {
  return (
    <>
      <AdminBackLink
        href="#/admin/users"
        label="К пользователям"
      />
      <AdminHeading
        title="Новая учётная запись"
        description="Укажите, кому нужен доступ к лаборатории."
      />
      <div className="admin-narrow-page">
        <AccountForm
          accounts={accounts}
          onSave={onSave}
        />
      </div>
    </>
  )
}
