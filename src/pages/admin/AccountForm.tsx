import { useId, useState, type FormEvent } from 'react'
import {
  accountRoleLabels,
  assignableRoles,
  isAccountEmailTaken,
  type Account,
} from '../../features/users/model/account'
import { Icon } from '../../shared/ui/Icon'
import { AdminSelect } from './ui/AdminSelect'
import { clearFieldError, readFormFields, reportFieldError } from './ui/adminForm'

const roleHelp = {
  student: 'Студент может брать оборудование и отмечать его возврат.',
  trustedStudent:
    'Заявки доверенного пользователя одобряются автоматически, если техника свободна.',
  curator: 'Куратор рассматривает заявки и ведёт мероприятия.',
}

interface AccountFormProps {
  account?: Account
  accounts: Account[]
  onSave: (account: Account) => void
}

export function AccountForm({ account, accounts, onSave }: AccountFormProps) {
  const roleHelpId = useId()
  const headingId = useId()
  const [role, setRole] = useState(
    assignableRoles.find((value) => value === account?.role) ?? 'student',
  )

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const field = readFormFields(form)
    const name = field('name')
    const email = field('email').toLowerCase()

    if (!name) {
      reportFieldError(form, 'name', 'Введите имя и фамилию.')
      return
    }
    if (isAccountEmailTaken(accounts, email, account?.id)) {
      reportFieldError(form, 'email', 'Учётная запись с такой почтой уже есть.')
      return
    }

    onSave({
      id: account?.id ?? crypto.randomUUID(),
      name,
      email,
      role,
      note: field('note'),
      active: !account || field('access') === 'active',
    })
    form.closest('dialog')?.close()
  }

  return (
    <form
      className={account ? 'admin-editor' : 'admin-panel admin-page-form'}
      method="post"
      aria-labelledby={account ? undefined : headingId}
      onSubmit={save}
      onInput={(event) => clearFieldError(event.target)}
    >
      {!account && <h2 id={headingId}>Имя, почта и роль</h2>}
      <label className="admin-field-wide">
        Имя и фамилия
        <input
          name="name"
          required
          maxLength={120}
          defaultValue={account?.name}
        />
      </label>
      <label className="admin-field-wide">
        Электронная почта
        <input
          name="email"
          type="email"
          required
          maxLength={254}
          placeholder={account ? undefined : 'student@example.org'}
          defaultValue={account?.email}
        />
      </label>
      {account && (
        <label className="admin-field-wide">
          Примечание
          <input
            name="note"
            maxLength={120}
            defaultValue={account.note}
          />
        </label>
      )}
      <label>
        Роль
        <AdminSelect
          name="role"
          value={role}
          aria-describedby={account ? undefined : roleHelpId}
          onChange={(event) => {
            const selected = assignableRoles.find((value) => value === event.target.value)
            if (selected) {
              setRole(selected)
            }
          }}
        >
          {assignableRoles.map((value) => (
            <option
              key={value}
              value={value}
            >
              {accountRoleLabels[value]}
            </option>
          ))}
        </AdminSelect>
      </label>
      {account ? (
        <label>
          Доступ
          <AdminSelect
            name="access"
            defaultValue={account.active ? 'active' : 'disabled'}
          >
            <option value="active">Активен</option>
            <option value="disabled">Отключён</option>
          </AdminSelect>
        </label>
      ) : (
        <p
          className="admin-form-help"
          id={roleHelpId}
          aria-live="polite"
        >
          {roleHelp[role]}
        </p>
      )}

      <div className="admin-form-actions">
        <button
          type="submit"
          className="admin-primary"
        >
          <Icon name="check" />
          {account ? 'Сохранить' : 'Создать учётную запись'}
        </button>
        {!account && (
          <a
            className="admin-secondary"
            href="#/admin/users"
          >
            Отмена
          </a>
        )}
      </div>
    </form>
  )
}
