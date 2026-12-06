import { useState } from 'react'
import { Icon } from '../../shared/ui/Icon'
import { Modal } from '../../shared/ui/Modal'
import { accountRoleLabels, filterAccounts, type Account } from '../../features/users/model/account'
import { adminAccountId } from '../../features/users/mocks/accounts'
import { AdminHeading } from './ui/AdminHeading'
import { AdminSelect } from './ui/AdminSelect'
import { AdminTable } from './ui/AdminTable'
import { AccountForm } from './AccountForm'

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
        <a
          className="admin-primary"
          href="#/admin/users/new"
        >
          <Icon name="plus" />
          Создать учётную запись
        </a>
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

function AccountEditor({ account, accounts, onSave }: UsersPageProps & { account: Account }) {
  const [formKey, setFormKey] = useState(0)

  return (
    <Modal
      title="Изменить учётную запись"
      trigger="Изменить"
      triggerClassName="admin-row-action"
      triggerLabel={`Изменить учётную запись: ${account.name}`}
      onClose={() => setFormKey((key) => key + 1)}
    >
      <AccountForm
        key={formKey}
        account={account}
        accounts={accounts}
        onSave={onSave}
      />
    </Modal>
  )
}
