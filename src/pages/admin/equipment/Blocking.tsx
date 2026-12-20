import { useState } from 'react'
export function Blocking({ item }: { item: { blocked: boolean; reason: string } }) {
  const [blocked, setBlocked] = useState(item.blocked)
  return (
    <>
      <label className="admin-choice">
        <input
          type="checkbox"
          name="blocked"
          checked={blocked}
          onChange={(event) => setBlocked(event.target.checked)}
        />
        Закрыть для бронирования
      </label>
      {blocked && (
        <label>
          Причина блокировки
          <textarea
            required
            name="blockReason"
            defaultValue={item.reason}
          />
        </label>
      )}
    </>
  )
}
