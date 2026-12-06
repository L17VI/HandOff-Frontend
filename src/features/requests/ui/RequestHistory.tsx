import type { RequestHistoryEntry } from '../model/draft'
import { Icon } from '../../../shared/ui/Icon'

const historyTitles: Record<RequestHistoryEntry['kind'], string> = {
  rejected: 'Заявка отклонена',
  extension_approved: 'Продление одобрено',
  extension_rejected: 'Продление отклонено',
  overlap_found: 'Обнаружено пересечение дат',
  submitted: 'Заявка отправлена',
  approved: 'Заявка одобрена',
  received: 'Вы отметили получение',
  return_marked: 'Вы отметили возврат',
  return_disputed: 'Сотрудник отметил спор по возврату',
  returned: 'Сотрудник подтвердил возврат',
  cancelled: 'Вы отменили заявку',
  staff_cancelled: 'Сотрудник отменил заявку',
  extension_requested: 'Вы запросили продление',
}

const staffHistoryTitles: Partial<Record<RequestHistoryEntry['kind'], string>> = {
  received: 'Получение отмечено',
  return_marked: 'Возврат отмечен',
  cancelled: 'Заявка отменена',
  extension_requested: 'Запрошено продление',
}

export function RequestHistory({
  entries,
  perspective = 'student',
}: {
  entries: RequestHistoryEntry[]
  perspective?: 'staff' | 'student'
}) {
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
            <h3>
              {(perspective === 'staff' && staffHistoryTitles[entry.kind]) ||
                historyTitles[entry.kind]}
            </h3>
            <time dateTime={entry.at}>
              {new Intl.DateTimeFormat('ru', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }).format(new Date(entry.at))}
            </time>
            {entry.note && <p>{entry.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}
