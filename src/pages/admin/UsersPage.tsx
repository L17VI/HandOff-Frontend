import { useState, type FormEvent } from 'react'
import { Icon } from '../../shared/ui/Icon'
import { Modal } from '../../shared/ui/Modal'
import {
  accountRoleLabels,
  assignableRoles,
  filterAccounts,
  isAccountEmailTaken,
  type Account,
} from '../../features/users/model/account'
import { adminAccountId } from '../../features/users/mocks/accounts'
import { AdminHeading } from './ui/AdminHeading'
import { AdminSelect } from './ui/AdminSelect'
import { AdminTable } from './ui/AdminTable'
import { clearFieldError, readFormFields, reportFieldError } from './ui/adminForm'

interface UsersPageProps {
  accounts: Account[]
  onSave: (account: Account) => void
}

export function UsersPage({ accounts, onSave }: UsersPageProps) {
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('')
  const matches = filterAccounts(accounts, query, role)

  function resetFilters() {
    setQuery('')
    setRole('')
  }

  return (
    <>
      <AdminHeading
        title="Пользователи"
        description="Учётные записи, роли и доступ к сервису."
      >
        <AccountEditor
          accounts={accounts}
          onSave={onSave}
        />
      </AdminHeading>

      <search
        className="admin-user-filters"
        aria-label="Поиск и фильтры пользователей"
      >
        <label className="admin-search">
          <span className="sr-only">Имя или электронная почта</span>
          <Icon name="search" />
          <input
            type="search"
            name="query"
            placeholder="Имя или электронная почта"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label>
          <span className="sr-only">Роль</span>
          <AdminSelect
            name="role"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="">Все роли</option>
            {Object.entries(accountRoleLabels).map(([value, label]) => (
              <option
                key={value}
                value={value}
              >
                {label}
              </option>
            ))}
          </AdminSelect>
        </label>
      </search>

      <p
        className="sr-only"
        role="status"
      >
        Найдено пользователей: {matches.length}
      </p>
      {matches.length ? (
        <AdminTable
          label="Пользователи и роли"
          headings={['Пользователь', 'Электронная почта', 'Роль', 'Доступ']}
        >
          {matches.map((account) => (
            <tr
              role="row"
              key={account.id}
            >
              <th
                scope="row"
                role="rowheader"
              >
                <div className="admin-equipment">
                  <Icon name="user" />
                  <div>
                    <strong>{account.name}</strong>
                    {account.note && <small>{account.note}</small>}
                  </div>
                </div>
              </th>
              <td
                role="cell"
                data-label="Электронная почта"
              >
                {account.email}
              </td>
              <td
                role="cell"
                data-label="Роль"
              >
                <span
                  className="admin-badge"
                  data-status={account.role}
                >
                  {accountRoleLabels[account.role]}
                </span>
              </td>
              <td
                role="cell"
                data-label="Доступ"
              >
                <span
                  className="admin-badge"
                  data-status={account.active ? 'available' : 'closed'}
                >
                  {account.active ? 'Активен' : 'Отключён'}
                </span>
              </td>
              <td role="cell">
                {account.id !== adminAccountId && (
                  <AccountEditor
                    account={account}
                    accounts={accounts}
                    onSave={onSave}
                  />
                )}
              </td>
            </tr>
          ))}
        </AdminTable>
      ) : (
        <div className="admin-empty">
          <p>Пользователи не найдены.</p>
          {(query || role) && (
            <button
              className="admin-row-action"
              type="button"
              onClick={resetFilters}
            >
              Сбросить фильтры
            </button>
          )}
        </div>
      )}
    </>
  )
}

function AccountEditor({ account, accounts, onSave }: UsersPageProps & { account?: Account }) {
  const [formKey, setFormKey] = useState(0)

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const field = readFormFields(form)
    const name = field('name')
    const email = field('email').toLowerCase()
    const role = assignableRoles.find((value) => value === field('role'))
    if (!name) {
      reportFieldError(form, 'name', 'Введите имя пользователя.')
      return
    }
    if (isAccountEmailTaken(accounts, email, account?.id)) {
      reportFieldError(form, 'email', 'Учётная запись с такой почтой уже есть.')
      return
    }
    if (!role) {
      return
    }

    onSave({
      id: account?.id ?? crypto.randomUUID(),
      name,
      email,
      role,
      note: field('note'),
      active: field('access') === 'active',
    })
    form.closest('dialog')?.close()
  }

  return (
    <Modal
      title={account ? 'Изменить учётную запись' : 'Создать учётную запись'}
      trigger={
        account ? (
          'Изменить'
        ) : (
          <>
            <Icon name="plus" />
            Создать учётную запись
          </>
        )
      }
      triggerClassName={account ? 'admin-row-action' : 'admin-primary'}
      triggerLabel={account ? `Изменить учётную запись: ${account.name}` : undefined}
      onClose={() => setFormKey((key) => key + 1)}
    >
      <form
        className="admin-editor"
        key={formKey}
        method="post"
        onSubmit={save}
        onInput={(event) => clearFieldError(event.target)}
      >
        <label className="admin-field-wide">
          Имя
          <input
            name="name"
            required
            autoComplete="name"
            maxLength={120}
            defaultValue={account?.name}
          />
        </label>
        <label className="admin-field-wide">
          Электронная почта
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            maxLength={254}
            defaultValue={account?.email}
          />
        </label>
        <label className="admin-field-wide">
          Примечание
          <input
            name="note"
            maxLength={120}
            defaultValue={account?.note}
          />
        </label>
        <label>
          Роль
          <AdminSelect
            name="role"
            defaultValue={account?.role ?? 'student'}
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
        <label>
          Доступ
          <AdminSelect
            name="access"
            defaultValue={account?.active === false ? 'disabled' : 'active'}
          >
            <option value="active">Активен</option>
            <option value="disabled">Отключён</option>
          </AdminSelect>
        </label>
        <button
          type="submit"
          className="admin-primary"
        >
          {account ? 'Сохранить' : 'Создать учётную запись'}
        </button>
      </form>
    </Modal>
  )
}
