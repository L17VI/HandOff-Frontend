import { ArchiveAction } from '../Archive'
import { useState } from 'react'
import {
  loadLocations,
  locationTypes,
  saveLocation,
  type Location,
} from '../../../features/storage/api/locations'
import { Editor, Search } from '../shared/Editor'
import { Section } from '../shared/Section'

function LocationEditor({ item, reload }: { item?: Location; reload: () => void }) {
  return (
    <Editor
      title={item ? 'Изменить место хранения' : 'Добавить место хранения'}
      trigger={item ? 'Изменить' : undefined}
      save={(form) => saveLocation(form, item)}
      onSaved={reload}
    >
      <label>
        Тип места
        <select
          name="locationType"
          defaultValue={item?.type}
        >
          {Object.entries(locationTypes).map(([key, title]) => (
            <option
              key={key}
              value={key}
            >
              {title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Корпус
        <input
          name="building"
          defaultValue={item?.building}
          maxLength={150}
        />
      </label>
      <label>
        Помещение
        <input
          name="room"
          required
          defaultValue={item?.room}
          maxLength={100}
        />
      </label>
      <label>
        Сектор
        <input
          name="sector"
          defaultValue={item?.sector}
          maxLength={100}
        />
      </label>
      <label>
        Номер коробки
        <input
          name="boxNumber"
          defaultValue={item?.box}
          maxLength={100}
        />
      </label>
      <label>
        Примечание
        <textarea
          name="notes"
          defaultValue={item?.notes}
        />
      </label>
    </Editor>
  )
}
export function Storage({ admin }: { admin: boolean }) {
  const [query, setQuery] = useState('')
  return (
    <Section
      title="Места хранения"
      load={loadLocations}
    >
      {(items, reload) => {
        const visible = items.filter((item) =>
          item.name.toLowerCase().includes(query.trim().toLowerCase()),
        )
        return (
          <>
            <div className="admin-actions">
              <Search
                label="Корпус, помещение или коробка"
                value={query}
                setValue={setQuery}
              />
              {admin && <LocationEditor reload={reload} />}
            </div>
            {!visible.length && <p>Места хранения не найдены.</p>}
            {visible.map((item) => (
              <article
                key={item.id}
                className="admin-record"
              >
                <div className="admin-actions">
                  <div className="grow">
                    <h2>{item.name}</h2>
                    <p>{locationTypes[item.type]}</p>
                  </div>
                  {admin && (
                    <LocationEditor
                      item={item}
                      reload={reload}
                    />
                  )}
                </div>
                {item.notes && <p>{item.notes}</p>}
                {admin && (
                  <div>
                    <ArchiveAction
                      kind="storage-locations"
                      id={item.id}
                      name={item.name}
                      onSaved={reload}
                    />
                  </div>
                )}
              </article>
            ))}
          </>
        )
      }}
    </Section>
  )
}
