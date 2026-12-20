import { api } from '../../../shared/api/client'
import { record, list, str, flag, id } from '../../../shared/api/decode'
import type { UserProfile } from '../model/user'
export async function loadProfile(): Promise<UserProfile> {
  const row = record(await api('/users/me'))
  const name = str(row.fullName)
  const grants = list(row.roles)
  const roles = grants.map((role) => str(role.code))
  const role = roles.includes('ADMIN')
    ? 'admin'
    : roles.includes('CURATOR')
      ? 'curator'
      : roles.includes('EVENT_CURATOR')
        ? 'eventCurator'
        : 'student'
  if (role === 'student' && !roles.includes('STUDENT')) {
    throw new Error('В профиле нет активных ролей. Обратитесь к администратору.')
  }
  return {
    canBook: role !== 'eventCurator' || roles.includes('STUDENT'),
    trusted: flag(row.isTrusted),
    eventIds: grants
      .filter((grant) => grant.code === 'EVENT_CURATOR' && grant.eventId)
      .map((grant) => id(grant.eventId)),
    name,
    email: str(row.email),
    role,
    initials: name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase(),
  }
}
