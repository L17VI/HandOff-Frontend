import { useEffect, useState } from 'react'
import { loadHistory } from '../api/history'
import type { RequestHistoryEntry } from '../model/draft'
import { Icon } from '../../../shared/ui/Icon'

const historyTitles: Record<RequestHistoryEntry['kind'], string> = {
  transition: 'Статус изменён',
  submitted: 'Заявка отправлена',
  rejected: 'Заявка отклонена',
  approved: 'Заявка одобрена',
  received: 'Оборудование выдано',
  return_marked: 'Возврат отмечен',
  returned: 'Сотрудник подтвердил возврат',
  cancelled: 'Заявка отменена',
  extension_approved: 'Продление одобрено',
  extension_rejected: 'В продлении отказано',
  extension_requested: 'Запрошено продление',
}

export function RequestHistory({
  entries: local,
  requestId,
}: {
  entries: RequestHistoryEntry[]
  requestId: string
}) {
  const [result, setResult] = useState<{
    local: RequestHistoryEntry[]
    data: RequestHistoryEntry[]
    failed: boolean
  }>()
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    loadHistory(requestId, local)
      .then((data) => {
        if (active) {
          setResult({ local, data, failed: false })
        }
      })
      .catch(() => {
        if (active) {
          setResult({ local, data: local, failed: true })
        }
      })
    return () => {
      active = false
    }
  }, [requestId, local, revision])
  const current = result?.local === local ? result : undefined
  const entries = current?.data ?? local
  return (
    <>
      {!current && <p role="status">Загружаем историю…</p>}
      {current?.failed && (
        <p role="alert">
          Полная история недоступна.{' '}
          <button
            type="button"
            className="underline"
            onClick={() => setRevision((value) => value + 1)}
          >
            Повторить
          </button>
        </p>
      )}
      <ol className="request-history">
        {entries.map((entry, index) => (
          <li key={`${entry.at}-${entry.kind}-${index}`}>
            <span
              className={`history-marker ${index === 0 ? 'is-latest' : ''}`}
              aria-hidden="true"
            >
              {index === 0 && <Icon name="check" />}
            </span>
            <div>
              <h3>{entry.title ?? historyTitles[entry.kind]}</h3>
              {entry.at && (
                <time dateTime={entry.at}>
                  {new Intl.DateTimeFormat('ru', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  }).format(new Date(entry.at))}
                </time>
              )}
              {entry.note && <p>{entry.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}
