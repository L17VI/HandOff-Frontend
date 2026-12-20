export interface UserProfile {
  canBook: boolean
  trusted: boolean
  eventIds: string[]
  name: string
  email: string
  role: 'student' | 'curator' | 'admin' | 'eventCurator'
  initials: string
}

export const userRoleLabels: Record<UserProfile['role'], string> = {
  student: 'Студент',
  curator: 'Куратор',
  admin: 'Администратор',
  eventCurator: 'Куратор мероприятия',
}
