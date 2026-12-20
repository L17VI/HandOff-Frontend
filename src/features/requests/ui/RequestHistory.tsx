import type { RequestHistoryEntry } from '../model/draft'
import { Icon } from '../../../shared/ui/Icon'

const historyTitles: Record<RequestHistoryEntry['kind'], string> = {
  submitted: 'Заявка отправлена',
  rejected: 'Заявка отклонена',
  approved: 'Заявка одобрена',
  received: 'Оборудование выдано',
  return_marked: 'Возврат отмечен',
  returned: 'Сотрудник подтвердил возврат',
  cancelled: 'Заявка отменена',
  extension_approved: 'Продление одобрено',
  extension_rejected: 'В продлении отказано',
  extension_requested: 'Вы запросили продление',
}

export function RequestHistory({ entries }: { entries: RequestHistoryEntry[] }) {
  return (
    <ol className="request-history">
      {entries.map((entry, index) => (
        <li key={`${entry.at}-${entry.kind}`}>
          <span
            className={`history-marker ${index === 0 ? 'is-latest' : ''}`}
            aria-hidden="true"
          >
            {index === 0 && <Icon name="check" />}
          </span>
          <div>
            <h3>{historyTitles[entry.kind]}</h3>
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
  )
}
