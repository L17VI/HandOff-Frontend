import { api } from '../../../shared/api/client'
import { id, str, flag, list, timestamp } from '../../../shared/api/decode'
import { field, numberField } from '../../../shared/api/form'

export const roles: Record<string, string> = {
  STUDENT: 'Студент',
  CURATOR: 'Куратор',
  EVENT_CURATOR: 'Куратор мероприятия',
  ADMIN: 'Администратор',
}
export async function loadUsers() {
  return list(await api('/users')).map((row) => ({
    id: id(row.id),
    email: str(row.email),
    name: str(row.fullName),
    contact: str(row.phoneOrTelegram ?? ''),
    trusted: flag(row.isTrusted),
    active: flag(row.isActive),
    roles: list(row.roles).map((role) => ({
      id: id(role.id),
      code: str(role.code),
      eventId: role.eventId ? id(role.eventId) : null,
      from: timestamp(role.validFrom),
      until: role.validUntil ? timestamp(role.validUntil) : null,
    })),
  }))
}
export type Account = Awaited<ReturnType<typeof loadUsers>>[number]
function roleData(form: FormData) {
  const roleCode = field(form, 'roleCode')
  return {
    roleCode,
    eventId: numberField(form, 'eventId'),
    validUntil: field(form, 'validUntil') || null,
  }
}
export function saveUser(form: FormData, user?: Account) {
  const data = {
    fullName: field(form, 'fullName'),
    phoneOrTelegram: field(form, 'phoneOrTelegram'),
    isTrusted: form.has('isTrusted'),
  }
  if (user) {
    return api('/users/' + user.id, 'PATCH', { ...data, isActive: form.has('isActive') })
  }
  return api('/users', 'POST', {
    ...data,
    ...roleData(form),
    email: field(form, 'email'),
    password: str(form.get('password')),
  })
}
export function grant(userId: string, form: FormData) {
  return api('/users/' + userId + '/roles', 'POST', {
    ...roleData(form),
    validFrom: field(form, 'validFrom') || null,
  })
}
export function revoke(userId: string, roleId: string) {
  return api('/users/' + userId + '/roles/' + roleId, 'DELETE')
}
