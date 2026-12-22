import { ArchiveAction } from '../Archive'
import { formatRequestPeriod, type StaffRequest } from '../../../features/requests'
import { staffStatus } from '../../staff/requests/status'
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
export function Stock({ admin, requests }: { admin: boolean; requests: StaffRequest[] }) {
  const [group, setGroup] = useState('all')
  const [place, setPlace] = useState('')
  const [category, setCategory] = useState('')

  const [query, setQuery] = useState('')
  const [condition, setCondition] = useState('')
  return (
    <Section<StockData>
      title="Экземпляры"
      load={admin ? loadStock : viewStock}
    >
      {(data, reload) => {
        const places = new Map(data.units.map((item) => [item.location.id, item.location.name]))
        const categories = new Map(
          data.models.map((model) => [model.category.id, model.category.name]),
        )
        const visible = data.units.filter(
          (item) =>
            (!place || item.location.id === place) &&
            (!category ||
              data.models.some(
                (model) => model.id === item.modelId && model.category.id === category,
              )) &&
            (group === 'all' ||
              (group === 'blocked' ? item.blocked : item.condition === 'WRITTEN_OFF')) &&
            (!condition || item.condition === condition) &&
            [item.name, item.inventory, item.serial, item.location.name, owners[item.owner]]
              .join(' ')
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        )
        return (
          <>
            <fieldset className="admin-catalog-groups">
              <legend className="sr-only">Раздел каталога</legend>
              {[
                ['all', 'Все позиции'],
                ['blocked', 'Закрытые'],
                ['written', 'Списанные'],
              ].map(([value, label]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="inventory-group"
                    value={value}
                    checked={value === group}
                    onChange={() => setGroup(value)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
            <div className="admin-actions">
              <label className="staff-form">
                <span className="sr-only">Место хранения</span>
                <select
                  value={place}
                  onChange={(event) => setPlace(event.target.value)}
                >
                  <option value="">Все места</option>
                  {[...places].map(([id, name]) => (
                    <option
                      key={id}
                      value={id}
                    >
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              {categories.size > 0 && (
                <label className="staff-form">
                  <span className="sr-only">Категория</span>
                  <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                  >
                    <option value="">Все категории</option>
                    {[...categories].map(([id, name]) => (
                      <option
                        key={id}
                        value={id}
                      >
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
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
                <details>
                  <summary className="cursor-pointer">История бронирования</summary>
                  <BookingHistory
                    requests={requests.filter((request) =>
                      request.units.some((unit) => unit.id === item.id),
                    )}
                  />
                </details>
                {admin && (
                  <div>
                    <ArchiveAction
                      kind="equipment-units"
                      id={item.id}
                      name={item.inventory}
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

function BookingHistory({ requests }: { requests: StaffRequest[] }) {
  if (!requests.length) {
    return <p>Нет доступных заявок.</p>
  }
  return (
    <ul>
      {requests.map((request) => (
        <li key={request.id}>
          <a
            className="underline"
            href={'#/requests/' + request.id}
          >
            № {request.id}, {request.applicant}, {formatRequestPeriod(request.range)},{' '}
            {staffStatus(request)}
          </a>
        </li>
      ))}
    </ul>
  )
}
