import { useState } from 'react'
import {
  adminInventory,
  publicInventory,
  addCategory,
  addRecommendation,
  removeRecommendation,
} from '../../../features/equipment/api/inventory'
import { Section } from '../shared/Section'
import { Choice, Editor } from '../shared/Editor'

export function Categories({ admin }: { admin: boolean }) {
  return (
    <Section
      title="Категории и задачи"
      load={admin ? adminInventory : publicInventory}
    >
      {(data, reload) => (
        <>
          {admin && (
            <div>
              <Editor
                title="Добавить категорию"
                save={addCategory}
                onSaved={reload}
              >
                <label>
                  Название
                  <input
                    name="name"
                    maxLength={100}
                    required
                  />
                </label>
                <label>
                  Код
                  <input
                    name="code"
                    maxLength={50}
                    required
                  />
                </label>
                <label>
                  Описание
                  <textarea name="description" />
                </label>
              </Editor>
            </div>
          )}
          {[
            { title: 'Категории', rows: data.categories },
            { title: 'Типы задач', rows: data.tasks },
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
      load={admin ? adminInventory : publicInventory}
    >
      {(data, reload) => {
        const rows = new Map(
          data.models.flatMap((model) =>
            model.recommendations.map(
              (entry) =>
                [
                  entry.id,
                  { ...entry, source: entry.category ? model.category.name : model.name },
                ] as const,
            ),
          ),
        )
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
            <p>
              Здесь видны рекомендации из карточек моделей. Рекомендации категории появятся, когда в
              ней будет оборудование.
            </p>
            {!rows.size && <p>Рекомендаций пока нет.</p>}
            {[...rows.values()].map((item) => (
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
