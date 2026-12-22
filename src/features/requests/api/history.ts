import { api } from '../../../shared/api/client'
import { list, str, timestamp } from '../../../shared/api/decode'
import type { RequestHistoryEntry } from '../model/draft'
const statuses: Record<string, string> = {
  PENDING: 'Заявка на рассмотрении',
  APPROVED: 'Заявка одобрена',
  REJECTED: 'Заявка отклонена',
  ISSUED: 'Оборудование выдано',
  RETURNED: 'Возврат отмечен',
  CANCELLED: 'Заявка отменена',
  OVERDUE: 'Срок возврата прошёл',
  DISPUTE: 'Открыт спор по возврату',
  EXPIRED: 'Срок получения истёк',
}
export async function loadHistory(id: string, local: RequestHistoryEntry[]) {
  const changes = list(await api('/requests/' + id + '/history'))
  if (!changes.length) {
    return local
  }
  const entries = changes.map((change): RequestHistoryEntry => {
    const status = str(change.toStatus)
    return {
      kind: 'transition',
      title:
        status === 'RETURNED' && change.fromStatus === 'DISPUTE'
          ? 'Спор закрыт'
          : (statuses[status] ?? status),
      at: timestamp(change.changedAt),
      note: [str(change.changedByFullName ?? ''), str(change.comment ?? '')]
        .filter(Boolean)
        .join('. '),
    }
  })
  const first = Math.min(...entries.map((entry) => Date.parse(entry.at ?? '')))
  const extras = local.filter(
    (entry) =>
      entry.kind.startsWith('extension_') ||
      (entry.kind === 'returned' &&
        !changes.some(
          (change) => change.fromStatus === 'DISPUTE' && change.toStatus === 'RETURNED',
        )) ||
      (entry.at && Date.parse(entry.at) < first - 1000),
  )
  return [...entries, ...extras].sort(
    (a, b) => (b.at ? Date.parse(b.at) : Infinity) - (a.at ? Date.parse(a.at) : Infinity),
  )
}
