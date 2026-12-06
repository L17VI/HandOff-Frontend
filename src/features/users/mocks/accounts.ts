import type { Account } from '../model/account'
import { currentUserMock } from './user'

export const adminAccountId = 'admin'

export const accountMocks: Account[] = [
  {
    id: 'anna',
    name: currentUserMock.name,
    email: currentUserMock.email,
    note: 'Магистратура, 1 курс',
    role: 'student',
    active: true,
  },
  {
    id: 'daria',
    name: 'Даша Белова',
    email: 'daria@example.org',
    note: 'Магистратура, 2 курс',
    role: 'trustedStudent',
    active: true,
  },
  {
    id: 'ekaterina',
    name: 'Екатерина Волкова',
    email: 'ekaterina@example.org',
    note: 'Координатор',
    role: 'curator',
    active: true,
  },
  {
    id: adminAccountId,
    name: 'Влада Сергеевна',
    email: 'admin@example.org',
    note: 'Администратор лаборатории',
    role: 'admin',
    active: true,
  },
]
