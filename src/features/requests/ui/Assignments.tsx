import { useCallback } from 'react'
import { loadUnits } from '../../equipment/api/inventory'
import { useResource } from '../../../shared/api/useResource'
import type { StaffRequest } from '../api/staff'

export function Assignments({ request, admin }: { request: StaffRequest; admin: boolean }) {
  const { start, end } = request.range
  const load = useCallback(() => loadUnits({ start, end }), [start, end])
  const { data, error, loading } = useResource(load)
  if (loading) {
    return <p role="status">Ищем свободные экземпляры…</p>
  }
  if (error) {
    return <p role="alert">{error}</p>
  }
  return (
    <>
      {request.items.map((item) => {
        const options =
          data?.filter(
            (unit) =>
              unit.modelId === item.id &&
              !unit.blocked &&
              unit.condition === 'WORKING' &&
              (admin || unit.owner !== 'PERSONAL_ADMIN') &&
              unit.location.type !== 'EXTERNAL_VENUE',
          ) ?? []
        return (
          <fieldset
            key={item.id}
            className="min-w-0"
          >
            <legend>
              {item.name}, выберите {item.quantity} шт.
            </legend>
            {!options.length && <p>Свободных экземпляров нет.</p>}
            {options.map((unit) => (
              <label
                key={unit.id}
                className="admin-choice"
              >
                <input
                  type="checkbox"
                  name={'unit-' + item.id}
                  value={unit.id}
                />
                {unit.inventory} / {unit.location.name}
              </label>
            ))}
          </fieldset>
        )
      })}
    </>
  )
}
