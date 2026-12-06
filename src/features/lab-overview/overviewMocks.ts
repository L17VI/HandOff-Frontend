export type LabMetric = 'pending' | 'issued' | 'overdue' | 'dispute'
type Attention = 'overdue' | 'dispute' | 'overlap'

export interface OverviewRequest {
  id: string
  equipmentId: string
  relatedRequestId?: string
  requester: string
  due: string
  status: 'pending' | 'issued' | 'dispute'
  attention?: Attention
  ownerApproval?: 'confirmed' | 'deferred'
  note?: string
}

export const overviewRequests: OverviewRequest[] = [
  {
    id: '042',
    equipmentId: '028',
    requester: 'Анна Соколова',
    due: '20 ноября',
    status: 'dispute',
    attention: 'dispute',
    note: 'Не вернули весь комплект',
  },
  {
    id: '039',
    equipmentId: '034',
    requester: 'Даша Белова',
    due: '18 ноября',
    status: 'issued',
    attention: 'overdue',
    note: 'Запрос на продление',
  },
  {
    id: '045',
    equipmentId: '035',
    requester: 'Анна Соколова',
    due: '18–20 ноября',
    status: 'pending',
    attention: 'overlap',
    relatedRequestId: '046',
  },
  {
    id: '046',
    equipmentId: '035',
    requester: 'Илья Петров',
    due: '18–20 ноября',
    status: 'pending',
    relatedRequestId: '045',
  },
  {
    id: '047',
    equipmentId: '034',
    requester: 'Мария Иванова',
    due: '24 ноября',
    status: 'pending',
  },
  { id: '040', equipmentId: '034', requester: 'Илья Петров', due: '22 ноября', status: 'issued' },
  { id: '041', equipmentId: '028', requester: 'Елена Ким', due: '23 ноября', status: 'issued' },
  { id: '043', equipmentId: '035', requester: 'Мария Иванова', due: '25 ноября', status: 'issued' },
]

export const attentionLabels: Record<Attention, string> = {
  dispute: 'Спор',
  overdue: 'Просрочено',
  overlap: 'Пересечение дат',
}

export function getOverviewEntries(
  metric: LabMetric,
  requests: OverviewRequest[] = overviewRequests,
) {
  return requests.filter((request) =>
    metric === 'overdue' ? request.attention === 'overdue' : request.status === metric,
  )
}
