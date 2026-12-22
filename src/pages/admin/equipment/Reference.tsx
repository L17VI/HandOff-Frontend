import { useState } from 'react'
import {
  adminInventory,
  publicInventory,
  adminRules,
  publicRules,
  saveReference,
  removeReference,
  type ReferenceKind,
  addRecommendation,
  removeRecommendation,
} from '../../../features/equipment/api/inventory'
import { Section } from '../shared/Section'
import { Choice, Editor } from '../shared/Editor'

type ReferenceItem = Awaited<ReturnType<typeof adminInventory>>['tasks'][number]
function ReferenceEditor({
  kind,
  item,
  reload,
}: {
  kind: ReferenceKind
  item?: ReferenceItem
  reload: () => void
}) {
  const title =
    (item ? 'Изменить ' : 'Добавить ') + (kind === 'categories' ? 'категорию' : 'тип задачи')
  return (
    <Editor
      title={title}
      trigger={item ? 'Изменить' : undefined}
      save={(form) => saveReference(kind, form, item?.id)}
      onSaved={reload}
    >
      <label>
        Название
        <input
          name="name"
          required
          maxLength={100}
          defaultValue={item?.name}
        />
      </label>
      <label>
        Код
        <input
          name="code"
          required
          maxLength={50}
          defaultValue={item?.code}
        />
      </label>
      <label>
        Описание
        <textarea
          name="description"
          maxLength={2000}
          defaultValue={item?.description}
        />
      </label>
    </Editor>
  )
}
export function Categories({ admin }: { admin: boolean }) {
  return (
    <Section
      title="Категории и задачи"
      load={admin ? adminInventory : publicInventory}
    >
      {(data, reload) => (
        <>
          {admin && (
            <div className="admin-actions">
              <ReferenceEditor
                kind="categories"
                reload={reload}
              />
              <ReferenceEditor
                kind="task-types"
                reload={reload}
              />
            </div>
          )}
          {[
            { title: 'Категории', kind: 'categories' as const, rows: data.categories },
            { title: 'Типы задач', kind: 'task-types' as const, rows: data.tasks },
          ].map((group) => (
            <section
              className="admin-record"
              key={group.title}
            >
              <h2>{group.title}</h2>
              {!group.rows.length && <p>Список пуст.</p>}
              {group.rows.map((item) => (
                <div
                  key={item.id}
                  className="border-t border-line pt-3"
                >
                  <strong>{item.name}</strong> <code className="text-sm">{item.code}</code>
                  <p>{item.description}</p>
                  {admin && (
                    <div className="admin-actions">
                      <ReferenceEditor
                        kind={group.kind}
                        item={item}
                        reload={reload}
                      />
                      <Editor
                        title="Удалить запись?"
                        trigger="Удалить"
                        submit="Удалить"
                        save={() => removeReference(group.kind, item.id)}
                        onSaved={reload}
                      >
                        <p>Удалить «{item.name}»? Используемую запись удалить нельзя.</p>
                      </Editor>
                    </div>
                  )}
                </div>
              ))}
            </section>
          ))}
        </>
      )}
    </Section>
  )
}

function RecommendationFields({ data }: { data: Awaited<ReturnType<typeof adminInventory>> }) {
  const [category, setCategory] = useState(false)
  return (
    <>
      <label>
        Для чего рекомендовать
        <select onChange={(event) => setCategory(event.target.value === 'category')}>
          <option value="model">Для модели</option>
          <option value="category">Для категории</option>
        </select>
      </label>
      <label>
        {category ? 'Категория' : 'Модель'}
        <select
          key={String(category)}
          required
          name={category ? 'sourceCategoryId' : 'sourceModelId'}
        >
          <option value="">Выберите из списка</option>
          {(category ? data.categories : data.models).map((item) => (
            <option
              key={item.id}
              value={item.id}
            >
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Что рекомендовать
        <select
          required
          name="target"
        >
          <option value="">Выберите модель</option>
          {data.models.map((item) => (
            <option
              key={item.id}
              value={item.id}
            >
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Количество
        <input
          required
          type="number"
          min={1}
          name="quantity"
          defaultValue={1}
        />
      </label>
      <Choice name="mandatory">Отметить как необходимое для работы</Choice>
      <label>
        Примечание
        <textarea name="note" />
      </label>
    </>
  )
}
export function Recommendations({ admin }: { admin: boolean }) {
  return (
    <Section
      title="Рекомендации"
      load={admin ? adminRules : publicRules}
    >
      {(data, reload) => {
        const rows = data.rules
        return (
          <>
            {admin && (
              <div>
                <Editor
                  title="Добавить рекомендацию"
                  save={addRecommendation}
                  onSaved={reload}
                >
                  <RecommendationFields data={data} />
                </Editor>
              </div>
            )}
            {!rows.length && <p>Рекомендаций пока нет.</p>}
            {rows.map((item) => (
              <article
                key={item.id}
                className="admin-record"
              >
                <div className="admin-actions">
                  <div className="grow">
                    <p>
                      {item.category ? 'Категория' : 'Модель'} «{item.source}»
                    </p>
                    <h2>
                      {item.target}, {item.quantity} шт.
                    </h2>
                  </div>
                  {admin && (
                    <Editor
                      title="Удалить рекомендацию?"
                      trigger="Удалить"
                      submit="Удалить"
                      save={() => removeRecommendation(item.id)}
                      onSaved={reload}
                    >
                      <p>
                        Для «{item.source}» больше не будет подсказки про «{item.target}».
                      </p>
                    </Editor>
                  )}
                </div>
                {item.mandatory && <strong>Необходимо для работы</strong>}
                {item.note && <p>{item.note}</p>}
              </article>
            ))}
          </>
        )
      }}
    </Section>
  )
}
