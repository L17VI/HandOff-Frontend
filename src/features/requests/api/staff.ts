import { collectIssues } from '../model/issues'
import { api } from '../../../shared/api/client'
import { record, list, str, id, flag } from '../../../shared/api/decode'
import { readRequest } from './requests'

function readStaffRequest(value: unknown) {
  const row = record(value)
  const user = record(row.user)
  const pending = list(row.extensions).find((item) => item.status === 'PENDING')
  return {
    ...readRequest(row),
    applicant: str(user.fullName),
    trusted: flag(user.isTrusted),
    ownerApproval: flag(row.requiresOwnerApproval),
    queued: flag(row.inQueue),
    extensionId: pending ? id(pending.id) : undefined,
  }
}
export type StaffRequest = ReturnType<typeof readStaffRequest>
export async function loadRequestDetail(requestId: string) {
  return readStaffRequest(await api('/requests/' + requestId))
}
export async function loadQueue() {
  return list(await api('/requests')).map(readStaffRequest)
}
export type Decision =
  | 'cancel'
  | 'approve'
  | 'reject'
  | 'pickup'
  | 'verify'
  | 'report'
  | 'extend'
  | 'denyExtension'
  | 'resolve'
  | 'reopen'

export async function decide(
  request: StaffRequest,
  action: Decision,
  form: FormData,
  issueId?: string,
) {
  const root = '/requests/' + request.id + '/'
  const note = str(form.get('note') ?? '').trim()
  if (['reject', 'denyExtension', 'resolve'].includes(action) && !note) {
    throw new Error('Добавьте пояснение.')
  }
  const post = async (path: string, body?: unknown) =>
    readStaffRequest(await api(root + path, 'POST', body))
  switch (action) {
    case 'approve': {
      if (!form.has('manual')) {
        return post('approve')
      }
      const unitAssignments = request.items.map((item) => {
        const unitIds = form.getAll('unit-' + item.id).map(Number)
        if (unitIds.length !== item.quantity) {
          throw new Error('Проверьте количество экземпляров для модели «' + item.name + '».')
        }
        return { requestItemId: Number(item.lineId), unitIds }
      })
      return post('approve', { unitAssignments })
    }
    case 'cancel':
    case 'pickup':
      return post(action)
    case 'reject':
      return post('reject', { rejectionReason: note })
    case 'verify':
      if (
        !request.units.length ||
        request.units.some((unit) => !form.getAll('checkedUnit').includes(unit.id))
      ) {
        throw new Error('Проверьте каждый экземпляр перед подтверждением возврата.')
      }
      return post('verify-return', { isComplete: true, issues: [] })
    case 'report': {
      const issues = await collectIssues(form, request.units)
      if (!issues.length) {
        throw new Error('Добавьте проблему.')
      }
      return post('verify-return', { isComplete: false, issues })
    }
    case 'extend':
    case 'denyExtension': {
      if (!request.extensionId) {
        throw new Error('Запрос уже рассмотрен.')
      }
      const path = 'extensions/' + request.extensionId + '/'
      return action === 'extend'
        ? post(path + 'approve')
        : post(path + 'reject', { rejectionReason: note })
    }
    case 'reopen':
    case 'resolve':
      if (!issueId) {
        throw new Error('Проблема не найдена.')
      }
      return readStaffRequest(
        await api(root + 'issues/' + issueId, 'PATCH', {
          isResolved: action === 'resolve',
          resolutionNotes: note,
        }),
      )
  }
}
