import { requestStatusLabels, type StaffRequest } from '../../../features/requests'
export function staffStatus(request: StaffRequest) {
  if (request.extension) {
    return 'Продление'
  }
  if (request.status === 'issued') {
    return 'Выдано'
  }
  if (request.status === 'approved') {
    return 'К выдаче'
  }
  return requestStatusLabels[request.status]
}
