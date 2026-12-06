import { useState, type FormEvent } from 'react'
import { Icon } from '../../shared/ui/Icon'
import { Modal } from '../../shared/ui/Modal'
import {
  countStoragePositions,
  formatStorage,
  type StorageLocation,
} from '../../features/storage/storage'
import type { InventoryItem } from '../../features/equipment/model/inventory'
import { AdminHeading } from './ui/AdminHeading'
import { AdminTable } from './ui/AdminTable'
import { clearFieldError, readFormFields, reportFieldError } from './ui/adminForm'

interface StoragePageProps {
  locations: StorageLocation[]
  inventory: InventoryItem[]
  onSave: (location: StorageLocation) => void
}

export function StoragePage({ locations, inventory, onSave }: StoragePageProps) {
  return (
    <>
      <AdminHeading
        title="Места хранения"
        description="Секторы, коробки и полки из карточек оборудования."
      >
        <StorageEditor
          locations={locations}
          onSave={onSave}
        />
      </AdminHeading>
      <aside className="admin-info">
        <Icon name="pin" />
        <div>
          <strong>Адрес места хранения</strong>
          <p>Указывайте сектор и номер так, как они написаны на коробке или полке.</p>
        </div>
      </aside>

      {locations.length ? (
        <AdminTable
          label="Места хранения"
          headings={['Место', 'Сектор', 'Коробка или полка', 'Позиций']}
        >
          {locations.map((location) => (
            <tr
              role="row"
              key={location.id}
            >
              <th
                scope="row"
                role="rowheader"
              >
                <div className="admin-equipment">
                  <Icon name={location.sector ? 'pin' : 'box'} />
                  <div>
                    <strong>{location.name}</strong>
                    {location.note && <small>{location.note}</small>}
                  </div>
                </div>
              </th>
              <td
                role="cell"
                data-label="Сектор"
              >
                {location.sector || 'Не указан'}
              </td>
              <td
                role="cell"
                data-label="Коробка или полка"
              >
                {location.container || 'Не указана'}
              </td>
              <td
                role="cell"
                data-label="Позиций"
              >
                {countStoragePositions(inventory, location.id)}
              </td>
              <td role="cell">
                <StorageEditor
                  location={location}
                  locations={locations}
                  onSave={onSave}
                />
              </td>
            </tr>
          ))}
        </AdminTable>
      ) : (
        <p className="admin-empty">Мест хранения пока нет.</p>
      )}
    </>
  )
}

function StorageEditor({
  location,
  locations,
  onSave,
}: Pick<StoragePageProps, 'locations' | 'onSave'> & { location?: StorageLocation }) {
  const [formKey, setFormKey] = useState(0)

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const field = readFormFields(form)
    const next = {
      id: location?.id ?? crypto.randomUUID(),
      name: field('name'),
      sector: field('sector'),
      container: field('container'),
      note: field('note'),
    }
    if (!next.name) {
      reportFieldError(form, 'name', 'Введите название места.')
      return
    }

    const address = formatStorage(next).toLocaleLowerCase('ru')
    if (
      locations.some(
        (entry) => entry.id !== next.id && formatStorage(entry).toLocaleLowerCase('ru') === address,
      )
    ) {
      reportFieldError(form, 'name', 'Место с таким адресом уже есть.')
      return
    }

    onSave(next)
    form.closest('dialog')?.close()
  }

  return (
    <Modal
      title={location ? 'Изменить место хранения' : 'Добавить место хранения'}
      trigger={
        location ? (
          'Изменить'
        ) : (
          <>
            <Icon name="plus" />
            Добавить место
          </>
        )
      }
      triggerClassName={location ? 'admin-row-action' : 'admin-primary'}
      triggerLabel={location ? `Изменить место: ${formatStorage(location)}` : undefined}
      onClose={() => setFormKey((key) => key + 1)}
    >
      <form
        className="admin-editor"
        key={formKey}
        method="post"
        onSubmit={save}
        onInput={(event) => {
          clearFieldError(event.target)
          const name = event.currentTarget.elements.namedItem('name')
          clearFieldError(name instanceof HTMLInputElement ? name : null)
        }}
      >
        <label className="admin-field-wide">
          Название
          <input
            name="name"
            required
            maxLength={80}
            defaultValue={location?.name}
          />
        </label>
        <label>
          Сектор
          <input
            name="sector"
            maxLength={24}
            defaultValue={location?.sector}
          />
        </label>
        <label>
          Коробка или полка
          <input
            name="container"
            maxLength={48}
            defaultValue={location?.container}
          />
        </label>
        <label className="admin-field-wide">
          Примечание
          <input
            name="note"
            maxLength={120}
            defaultValue={location?.note}
          />
        </label>
        <button
          type="submit"
          className="admin-primary"
        >
          {location ? 'Сохранить' : 'Добавить место'}
        </button>
      </form>
    </Modal>
  )
}
