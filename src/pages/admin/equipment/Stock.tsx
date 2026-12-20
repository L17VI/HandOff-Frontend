import { useState } from 'react'
import {
  loadStock,
  viewStock,
  saveUnit,
  owners,
  conditions,
  type Unit,
} from '../../../features/equipment/api/inventory'
import { Editor, Choice, Search } from '../shared/Editor'
import { Section } from '../shared/Section'
import { Blocking } from './Blocking'

type StockData = Awaited<ReturnType<typeof loadStock>>
function UnitEditor({ data, item, reload }: { data: StockData; item?: Unit; reload: () => void }) {
  return (
    <Editor
      title={item ? 'Изменить экземпляр' : 'Добавить экземпляр'}
      trigger={item ? 'Изменить' : undefined}
      save={(form) => saveUnit(form, item)}
      onSaved={reload}
    >
      <label>
        Модель
        <select
          required
          name="modelId"
          defaultValue={item?.modelId ?? ''}
        >
          <option value="">Выберите модель</option>
          {data.models.map((model) => (
            <option
              key={model.id}
              value={model.id}
            >
              {model.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Инвентарный номер
        <input
          required
          name="inventoryNumber"
          defaultValue={item?.inventory}
          maxLength={100}
        />
      </label>
      <label>
        Серийный номер
        <input
          name="serialNumber"
          defaultValue={item?.serial}
          maxLength={150}
        />
      </label>
      <label>
        Место хранения
        <select
          required
          name="locationId"
          defaultValue={item?.location.id ?? ''}
        >
          <option value="">Выберите место</option>
          {data.locations.map((location) => (
            <option
              key={location.id}
              value={location.id}
            >
              {location.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Владелец
        <select
          name="ownerInfo"
          defaultValue={item?.owner}
        >
          {Object.entries(owners).map(([code, name]) => (
            <option
              key={code}
              value={code}
            >
              {name}
            </option>
          ))}
        </select>
      </label>
      <Choice
        name="pass"
        checked={item?.pass}
      >
        Нужен материальный пропуск
      </Choice>
      <label>
        Состояние
        <select
          name="conditionStatus"
          defaultValue={item?.condition}
        >
          {Object.entries(conditions).map(([code, name]) => (
            <option
              key={code}
              value={code}
            >
              {name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Примечание о состоянии
        <textarea
          name="notes"
          defaultValue={item?.notes}
        />
      </label>
      {item && <Blocking item={item} />}
    </Editor>
  )
}
export function Stock({ admin }: { admin: boolean }) {
  const [query, setQuery] = useState('')
  const [condition, setCondition] = useState('')
  return (
    <Section<StockData>
      title="Экземпляры"
      load={admin ? loadStock : viewStock}
    >
      {(data, reload) => {
        const visible = data.units.filter(
          (item) =>
            (!condition || item.condition === condition) &&
            [item.name, item.inventory, item.serial, item.location.name, owners[item.owner]]
              .join(' ')
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        )
        return (
          <>
            <div className="admin-actions">
              <Search
                label="Модель, номер, место или владелец"
                value={query}
                setValue={setQuery}
              />
              <label className="staff-form">
                <span className="sr-only">Состояние</span>
                <select
                  value={condition}
                  onChange={(event) => setCondition(event.target.value)}
                >
                  <option value="">Все состояния</option>
                  {Object.entries(conditions).map(([code, name]) => (
                    <option
                      key={code}
                      value={code}
                    >
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              {admin && (
                <UnitEditor
                  data={data}
                  reload={reload}
                />
              )}
            </div>
            {!visible.length && <p>Экземпляры не найдены.</p>}
            {visible.map((item) => (
              <article
                className="admin-record"
                key={item.id}
              >
                <div className="admin-actions">
                  <div className="grow">
                    <h2>{item.name}</h2>
                    <p>
                      Инв. № {item.inventory} {item.serial && ' / Серийный № ' + item.serial}
                    </p>
                  </div>
                  <strong>{conditions[item.condition]}</strong>
                  {admin && (
                    <UnitEditor
                      data={data}
                      item={item}
                      reload={reload}
                    />
                  )}
                </div>
                <p>
                  {item.location.name} / {owners[item.owner]}
                  {item.pass && ' / Нужен пропуск'}
                </p>
                {item.notes && <p>{item.notes}</p>}
                {item.blocked && <strong>Бронирование закрыто. {item.reason}</strong>}
              </article>
            ))}
          </>
        )
      }}
    </Section>
  )
}
