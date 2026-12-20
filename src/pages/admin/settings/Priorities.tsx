import { useState } from 'react'
import { loadTasks } from '../../../features/equipment/api/inventory'
import { useResource } from '../../../shared/api/useResource'
export function Priorities({ value }: { value: string }) {
  const { data = [], error, loading, refresh } = useResource(loadTasks)
  const [order, setOrder] = useState(() =>
    value
      .split(',')
      .map((code) => code.trim())
      .filter(Boolean),
  )
  function move(index: number, offset: number) {
    const next = [...order]
    next.splice(index, 1)
    next.splice(index + offset, 0, order[index])
    setOrder(next)
  }
  return (
    <fieldset className="grid gap-3">
      <legend>Приоритет задач</legend>
      <p>Чем выше задача в списке, тем выше её приоритет.</p>
      <input
        type="hidden"
        name="settingValue"
        value={order.join(',')}
      />
      {loading && <p role="status">Загружаем задачи…</p>}
      {error && (
        <p role="alert">
          {error}{' '}
          <button
            type="button"
            onClick={refresh}
          >
            Повторить
          </button>
        </p>
      )}
      {order.map((code, index) => {
        const name = data.find((task) => task.code === code)?.name ?? code
        return (
          <div
            key={code}
            className="flex flex-wrap items-center gap-2"
          >
            <strong className="grow">
              {index + 1}. {name}
            </strong>
            <button
              type="button"
              className="request-secondary"
              disabled={!index}
              aria-label={'Выше: ' + name}
              onClick={() => move(index, -1)}
            >
              ↑
            </button>
            <button
              type="button"
              className="request-secondary"
              disabled={index === order.length - 1}
              aria-label={'Ниже: ' + name}
              onClick={() => move(index, 1)}
            >
              ↓
            </button>
            <button
              type="button"
              disabled={order.length === 1}
              onClick={() => setOrder(order.filter((item) => item !== code))}
            >
              Убрать
            </button>
          </div>
        )
      })}
      {data
        .filter((task) => !order.includes(task.code))
        .map((task) => (
          <button
            type="button"
            className="request-secondary"
            key={task.code}
            onClick={() => setOrder([...order, task.code])}
          >
            Добавить «{task.name}»
          </button>
        ))}
    </fieldset>
  )
}
