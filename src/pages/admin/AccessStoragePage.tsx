import { useState, type FormEvent } from 'react'
import {
  canCloseBooking,
  equipmentConditions,
  withEquipmentCondition,
  type InventoryItem,
} from '../../features/equipment/model/inventory'
import type { OverviewRequest } from '../../features/lab-overview/overviewMocks'
import {
  formatStorage,
  isStorageAddressTaken,
  type StorageLocation,
} from '../../features/storage/storage'
import { adminAccountId } from '../../features/users/mocks/accounts'
import {
  accountRoleHelp,
  accountRoleLabels,
  assignableRoles,
  type Account,
} from '../../features/users/model/account'
import { AdminHeading } from './ui/AdminHeading'
import { AdminSelect } from './ui/AdminSelect'
import { clearFieldError, readFormFields, reportFieldError } from './ui/adminForm'

interface AccessStoragePageProps {
  accounts: Account[]
  locations: StorageLocation[]
  inventory: InventoryItem[]
  requests: OverviewRequest[]
  onSaveAccount: (account: Account) => void
  onSaveLocation: (location: StorageLocation) => void
  onSaveEquipment: (item: InventoryItem) => void
  onOwnerApproval: (id: string, status: NonNullable<OverviewRequest['ownerApproval']>) => void
}

export function AccessStoragePage(props: AccessStoragePageProps) {
  return (
    <>
      <AdminHeading
        title="Управление доступом и хранением"
        description="Меняйте роли и адреса хранения, отмечайте состояние техники и согласие владельца."
      />
      <div className="admin-management-grid">
        <RoleCard
          accounts={props.accounts}
          onSaveAccount={props.onSaveAccount}
        />
        <StorageCard
          locations={props.locations}
          onSaveLocation={props.onSaveLocation}
        />
        <OwnerApprovalCard
          inventory={props.inventory}
          requests={props.requests}
          onOwnerApproval={props.onOwnerApproval}
        />
        <ConditionCard
          inventory={props.inventory}
          onSaveEquipment={props.onSaveEquipment}
        />
      </div>
    </>
  )
}

function RoleCard({
  accounts,
  onSaveAccount,
}: Pick<AccessStoragePageProps, 'accounts' | 'onSaveAccount'>) {
  const available = accounts.filter(
    (account) => account.id !== adminAccountId && account.role !== 'admin',
  )
  const [id, setId] = useState('')
  const account = available.find((entry) => entry.id === id) ?? available[0]

  return (
    <section
      className="admin-panel admin-page-form"
      aria-labelledby="manage-role"
    >
      <h2 id="manage-role">Изменить роль</h2>
      {account ? (
        <>
          <label>
            Учётная запись
            <AdminSelect
              value={account.id}
              onChange={(event) => setId(event.target.value)}
            >
              {available.map((entry) => (
                <option
                  key={entry.id}
                  value={entry.id}
                >
                  {entry.name} ({entry.email})
                </option>
              ))}
            </AdminSelect>
          </label>
          <RoleForm
            key={`${account.id}-${account.role}`}
            account={account}
            onSave={onSaveAccount}
          />
        </>
      ) : (
        <p className="admin-form-help">Нет учётных записей, у которых можно поменять роль.</p>
      )}
    </section>
  )
}

function RoleForm({ account, onSave }: { account: Account; onSave: (account: Account) => void }) {
  const [role, setRole] = useState(
    assignableRoles.find((value) => value === account.role) ?? 'student',
  )

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave({ ...account, role })
  }

  return (
    <form
      className="admin-page-form"
      aria-labelledby="manage-role"
      method="post"
      onSubmit={save}
    >
      <label>
        Роль
        <AdminSelect
          name="role"
          value={role}
          aria-describedby="manage-role-help"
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
      <p
        className="admin-form-help"
        id="manage-role-help"
        aria-live="polite"
      >
        {accountRoleHelp[role]}
      </p>
      <div className="admin-form-actions">
        <button
          type="submit"
          className="admin-primary"
        >
          Сохранить роль
        </button>
        <button
          type="button"
          className="admin-secondary"
          onClick={() => {
            const original = assignableRoles.find((value) => value === account.role)
            if (original) {
              setRole(original)
            }
          }}
        >
          Отмена
        </button>
      </div>
    </form>
  )
}

function StorageCard({
  locations,
  onSaveLocation,
}: Pick<AccessStoragePageProps, 'locations' | 'onSaveLocation'>) {
  const [id, setId] = useState('')
  const location = locations.find((entry) => entry.id === id) ?? locations[0]

  function save(event: FormEvent<HTMLFormElement>, current: StorageLocation) {
    event.preventDefault()
    const form = event.currentTarget
    const field = readFormFields(form)
    const next = { ...current, sector: field('sector'), container: field('container') }

    if (isStorageAddressTaken(locations, next)) {
      reportFieldError(form, 'container', 'Место с таким адресом уже есть.')
      return
    }

    onSaveLocation(next)
  }

  return (
    <section
      className="admin-panel admin-page-form"
      aria-labelledby="manage-storage"
    >
      <h2 id="manage-storage">Изменить место хранения</h2>
      <p className="admin-form-help">Адрес появится в карточке и при возврате оборудования.</p>
      {location ? (
        <>
          <label>
            Место хранения
            <AdminSelect
              value={location.id}
              onChange={(event) => setId(event.target.value)}
            >
              {locations.map((entry) => (
                <option
                  key={entry.id}
                  value={entry.id}
                >
                  {formatStorage(entry)}
                </option>
              ))}
            </AdminSelect>
          </label>
          <form
            className="admin-page-form"
            key={`${location.id}-${location.sector}-${location.container}`}
            aria-labelledby="manage-storage"
            method="post"
            onSubmit={(event) => save(event, location)}
            onInput={(event) => {
              const container = event.currentTarget.elements.namedItem('container')
              clearFieldError(container instanceof HTMLInputElement ? container : null)
            }}
            onReset={(event) => {
              const container = event.currentTarget.elements.namedItem('container')
              clearFieldError(container instanceof HTMLInputElement ? container : null)
            }}
          >
            <div className="admin-storage-fields">
              <label>
                Сектор
                <input
                  name="sector"
                  maxLength={24}
                  defaultValue={location.sector}
                />
              </label>
              <label>
                Коробка или полка
                <input
                  name="container"
                  maxLength={48}
                  defaultValue={location.container}
                />
              </label>
            </div>
            <div className="admin-form-actions">
              <button
                type="submit"
                className="admin-primary"
              >
                Сохранить место
              </button>
              <button
                type="reset"
                className="admin-secondary"
              >
                Отмена
              </button>
            </div>
          </form>
        </>
      ) : (
        <p className="admin-form-help">Добавьте место в разделе «Места хранения».</p>
      )}
    </section>
  )
}

function OwnerApprovalCard({
  inventory,
  requests,
  onOwnerApproval,
}: Pick<AccessStoragePageProps, 'inventory' | 'requests' | 'onOwnerApproval'>) {
  const [id, setId] = useState('')
  const eligible = requests.filter(
    (request) =>
      request.status === 'pending' &&
      inventory.some((item) => request.equipmentIds.includes(item.id) && item.owner !== 'lab'),
  )
  const request = eligible.find((entry) => entry.id === id) ?? eligible[0]
  const labels = { confirmed: 'Владелец согласовал', deferred: 'Согласование отложено' }
  const status = request?.ownerApproval

  return (
    <section
      className="admin-panel admin-page-form"
      aria-labelledby="manage-owner"
    >
      <h2 id="manage-owner">Согласование с владельцем</h2>
      {request ? (
        <>
          <label>
            Заявка
            <AdminSelect
              value={request.id}
              onChange={(event) => setId(event.target.value)}
            >
              {eligible.map((entry) => (
                <option
                  key={entry.id}
                  value={entry.id}
                >
                  № {entry.id}, {inventory.find((item) => item.id === entry.equipmentIds[0])?.name}
                </option>
              ))}
            </AdminSelect>
          </label>
          <p className="admin-form-help">
            {request.requester}. Отметьте согласие владельца перед одобрением заявки.
          </p>
          <p>
            <span
              className="admin-badge"
              data-status={status === 'confirmed' ? 'available' : 'draft'}
            >
              {status ? labels[status] : 'Требуется согласование'}
            </span>
          </p>
          {status !== 'confirmed' && (
            <div className="admin-form-actions">
              <button
                type="button"
                className="admin-primary"
                onClick={() => onOwnerApproval(request.id, 'confirmed')}
              >
                Владелец согласовал
              </button>
              {status !== 'deferred' && (
                <button
                  type="button"
                  className="admin-secondary"
                  onClick={() => onOwnerApproval(request.id, 'deferred')}
                >
                  Отложить
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <p className="admin-form-help">Нет заявок, для которых нужно согласие владельца.</p>
      )}
    </section>
  )
}

function ConditionCard({
  inventory,
  onSaveEquipment,
}: Pick<AccessStoragePageProps, 'inventory' | 'onSaveEquipment'>) {
  const available = inventory.filter((item) => item.status !== 'archived')
  const [id, setId] = useState('')
  const item = available.find((entry) => entry.id === id) ?? available[0]

  function save(event: FormEvent<HTMLFormElement>, current: InventoryItem) {
    event.preventDefault()
    const value = readFormFields(event.currentTarget)('condition')
    const condition = Object.keys(equipmentConditions).find(
      (key): key is InventoryItem['condition'] => key === value,
    )
    if (condition) {
      onSaveEquipment(withEquipmentCondition(current, condition))
    }
  }

  return (
    <section
      className="admin-panel admin-page-form"
      aria-labelledby="manage-condition"
    >
      <h2 id="manage-condition">Состояние оборудования</h2>
      {item ? (
        <>
          <label>
            Оборудование
            <AdminSelect
              value={item.id}
              onChange={(event) => setId(event.target.value)}
            >
              {available.map((entry) => (
                <option
                  key={entry.id}
                  value={entry.id}
                >
                  {entry.name}, № {entry.id}
                </option>
              ))}
            </AdminSelect>
          </label>
          <form
            className="admin-page-form"
            key={`${item.id}-${item.condition}`}
            method="post"
            aria-labelledby="manage-condition"
            onSubmit={(event) => save(event, item)}
          >
            <label>
              Состояние
              <AdminSelect
                name="condition"
                defaultValue={item.condition}
              >
                {Object.entries(equipmentConditions).map(([value, name]) => (
                  <option
                    key={value}
                    value={value}
                  >
                    {name}
                  </option>
                ))}
              </AdminSelect>
            </label>
            <p className="admin-form-help">
              Оборудование доступно для новых броней только в рабочем состоянии.
            </p>
            <div className="admin-form-actions">
              <button
                type="submit"
                className="admin-primary"
              >
                Сохранить состояние
              </button>
              {canCloseBooking(item) && (
                <a
                  className="admin-secondary"
                  href={`#/admin/catalog/${encodeURIComponent(item.id)}/close-booking`}
                >
                  Закрыть для брони
                </a>
              )}
            </div>
          </form>
        </>
      ) : (
        <p className="admin-form-help">В каталоге пока нет оборудования.</p>
      )}
    </section>
  )
}
