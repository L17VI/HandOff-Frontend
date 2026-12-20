import { useState, type ReactNode } from 'react'
import { useResource } from '../../../shared/api/useResource'

interface SectionProps<T> {
  title: string
  load: () => Promise<T>
  children: (data: T, refresh: () => void) => ReactNode
}
export function Section<T>({ title, load, children }: SectionProps<T>) {
  const { data, error, loading, refresh } = useResource(load)
  const [saved, setSaved] = useState(false)
  function reload() {
    setSaved(true)
    refresh()
  }
  return (
    <section className="grid min-w-0 grid-cols-1 gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{title}</h1>
        <button
          type="button"
          className="request-secondary"
          disabled={loading}
          onClick={() => {
            setSaved(false)
            refresh()
          }}
        >
          Обновить
        </button>
      </div>
      {loading ? (
        <p role="status">Загружаем данные…</p>
      ) : error ? (
        <p role="alert">
          {saved ? 'Изменения сохранены, но список не обновился. ' : ''}
          {error}
        </p>
      ) : (
        saved && <p role="status">Изменения сохранены.</p>
      )}
      {data !== undefined && !error && children(data, reload)}
    </section>
  )
}
