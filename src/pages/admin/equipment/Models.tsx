import { ArchiveAction } from '../Archive'
import { Specs } from './Specs'
import { useState } from 'react'
import {
  editableModels,
  publicInventory,
  saveModel,
  type Model,
} from '../../../features/equipment/api/inventory'
import { EquipmentImage } from '../../../features/equipment'
import { Section } from '../shared/Section'
import { Editor, Search } from '../shared/Editor'
import { Blocking } from './Blocking'

type Inventory = Awaited<ReturnType<typeof publicInventory>> & {
  defaultDays?: string
  defaultHours?: string
}
function ModelEditor({
  data,
  item,
  reload,
}: {
  data: Inventory
  item?: Model
  reload: () => void
}) {
  return (
    <Editor
      title={item ? 'Изменить модель' : 'Добавить модель'}
      trigger={item ? 'Изменить' : undefined}
      save={(form) => saveModel(form, item)}
      onSaved={reload}
    >
      <label>
        Название
        <input
          name="name"
          required
          maxLength={255}
          defaultValue={item?.name}
        />
      </label>
      <label>
        Категория
        <select
          name="categoryId"
          required
          defaultValue={item?.category.id ?? ''}
        >
          <option value="">Выберите категорию</option>
          {data.categories.map((category) => (
            <option
              value={category.id}
              key={category.id}
            >
              {category.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Производитель
        <input
          name="brand"
          maxLength={100}
          defaultValue={item?.brand}
        />
      </label>
      <label>
        Маркировка модели
        <input
          name="model"
          maxLength={150}
          defaultValue={item?.model}
        />
      </label>
      <label>
        Загрузить новое фото (JPEG, PNG или WebP)
        <input
          type="file"
          name="photoFile"
          accept="image/jpeg,image/png,image/webp"
        />
      </label>
      <p className="text-sm text-muted">
        Выбранный файл заменит ссылку. Фото будет доступно всем, у кого есть ссылка.
      </p>
      <label>
        Ссылка или путь к фото
        <input
          name="photoUrl"
          maxLength={500}
          defaultValue={item?.photo}
        />
      </label>
      <Specs values={item?.specs ?? {}} />
      <fieldset className="grid gap-2">
        <legend>Допустимые задачи</legend>
        <p className="text-sm text-muted">Если ничего не отмечено, подходят все задачи.</p>
        {data.tasks.map((task) => (
          <label
            key={task.id}
            className="admin-choice"
          >
            <input
              type="checkbox"
              name="tasks"
              value={task.id}
              defaultChecked={item?.tasks.some((t) => t.id === task.id)}
            />
            {task.name}
          </label>
        ))}
      </fieldset>
      <p>
        Оставьте поле пустым, чтобы использовать общее правило. Введите значение, чтобы закрепить
        его за моделью.
      </p>
      <label>
        Максимальный срок в днях
        <input
          name="days"
          type="number"
          min={1}
          placeholder={data.defaultDays}
          defaultValue={item?.daysOverride}
        />
      </label>
      <label>
        Минимальный срок предзаказа в часах
        <input
          name="hours"
          type="number"
          min={0}
          placeholder={data.defaultHours}
          defaultValue={item?.hoursOverride}
        />
      </label>
      {item && <Blocking item={item} />}
    </Editor>
  )
}
export function Models({ admin }: { admin: boolean }) {
  const [query, setQuery] = useState('')
  return (
    <Section
      title="Модели оборудования"
      load={admin ? editableModels : publicInventory}
    >
      {(data, reload) => {
        const visible = data.models.filter((item) =>
          [item.name, item.category.name, item.brand, item.model]
            .join(' ')
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
        )
        return (
          <>
            <div className="admin-actions">
              <Search
                value={query}
                setValue={setQuery}
                label="Модель, производитель или категория"
              />
              {admin && (
                <ModelEditor
                  data={data}
                  reload={reload}
                />
              )}
            </div>
            {!visible.length && <p>Модели не найдены.</p>}
            {visible.map((item) => (
              <article
                key={item.id}
                className="admin-record"
              >
                <div className="admin-actions">
                  <EquipmentImage
                    src={item.photo || undefined}
                    alt=""
                    className="h-16 w-22 object-contain"
                  />
                  <div className="grow">
                    <h2>{item.name}</h2>
                    <p>
                      {item.category.name} / {item.brand} {item.model}
                    </p>
                  </div>
                  {admin && (
                    <ModelEditor
                      item={item}
                      data={data}
                      reload={reload}
                    />
                  )}
                </div>
                {item.blocked && <strong>Бронирование закрыто. {item.reason}</strong>}
                <p>
                  До {item.days} дн. / Предзаказ за {item.hours} ч. /{' '}
                  {item.tasks.map((task) => task.name).join(', ') || 'Все задачи'}
                </p>
                {admin && (
                  <div>
                    <ArchiveAction
                      kind="equipment-models"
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
