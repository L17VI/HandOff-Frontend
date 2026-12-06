import { userRoleLabels } from './user'

export const accountRoleLabels = {
  ...userRoleLabels,
  trustedStudent: 'Доверенный пользователь',
  curator: 'Куратор',
  admin: 'Администратор',
} as const

export type AccountRole = keyof typeof accountRoleLabels
export const assignableRoles = ['student', 'trustedStudent', 'curator'] as const

export interface Account {
  id: string
  name: string
  email: string
  note: string
  role: AccountRole
  active: boolean
}

export function filterAccounts(accounts: Account[], query: string, role: string) {
  const search = query.trim().toLocaleLowerCase('ru')
  return accounts.filter(
    (account) =>
      (!role || account.role === role) &&
      [account.name, account.email].some((value) => value.toLocaleLowerCase('ru').includes(search)),
  )
}

export function isAccountEmailTaken(accounts: Account[], email: string, currentId?: string) {
  return accounts.some(
    (account) => account.id !== currentId && account.email.toLowerCase() === email.toLowerCase(),
  )
}

export const accountRoleHelp = {
  student: 'Студент может брать оборудование и отмечать его возврат.',
  trustedStudent:
    'Заявки доверенного пользователя одобряются автоматически, если техника свободна.',
  curator: 'Куратор рассматривает заявки и ведёт мероприятия.',
}
