import { useRef, useState } from 'react'
function specRow(id: number, name: string, value: unknown) {
  const type =
    typeof value === 'string'
      ? 'text'
      : typeof value === 'number'
        ? 'number'
        : typeof value === 'boolean'
          ? 'boolean'
          : Array.isArray(value) &&
              value.every((v) => typeof v === 'string' && !v.includes('\n') && v.trim() === v && v)
            ? 'list'
            : 'json'
  return {
    id,
    name,
    type,
    value:
      type === 'list'
        ? Array.isArray(value)
          ? value.join('\n')
          : ''
        : type === 'json'
          ? JSON.stringify(value)
          : String(value),
  }
}
export function Specs({ values }: { values: Record<string, unknown> }) {
  const [rows, setRows] = useState(() =>
    Object.entries(values).map(([name, value], i) => specRow(i, name, value)),
  )
  const next = useRef(rows.length)
  return (
    <fieldset className="grid gap-3">
      <legend>Характеристики</legend>
      {rows.map((row) => (
        <div
          key={row.id}
          className="grid min-w-0 gap-3 border-b border-line pb-3"
        >
          <label>
            Название
            <input
              name="specName"
              required
              defaultValue={row.name}
              placeholder="Например, цвет"
            />
          </label>
          <label>
            Формат
            <select
              name="specType"
              value={row.type}
              onChange={(event) =>
                setRows(
                  rows.map((item) =>
                    item.id === row.id ? { ...row, type: event.target.value } : item,
                  ),
                )
              }
            >
              <option value="text">Текст</option>
              <option value="number">Число</option>
              <option value="list">Список</option>
              <option value="boolean">Да или нет</option>
              <option value="json">Сложное значение (JSON)</option>
            </select>
          </label>
          <label>
            {row.type === 'list' ? 'Значения по одному в строке' : 'Значение'}
            {row.type === 'boolean' ? (
              <select
                name="specValue"
                defaultValue={row.value}
              >
                <option value="true">Да</option>
                <option value="false">Нет</option>
              </select>
            ) : (
              <textarea
                name="specValue"
                rows={row.type === 'list' ? 3 : 1}
                defaultValue={row.value}
              />
            )}
          </label>
          <button
            className="request-secondary"
            type="button"
            onClick={() => setRows(rows.filter((item) => item.id !== row.id))}
          >
            Убрать характеристику
          </button>
        </div>
      ))}
      <button
        type="button"
        className="request-secondary"
        onClick={() => setRows([...rows, specRow(next.current++, '', '')])}
      >
        Добавить характеристику
      </button>
    </fieldset>
  )
}
