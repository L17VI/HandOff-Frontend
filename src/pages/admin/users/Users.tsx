import { useState } from 'react'
import type { LabEvent } from '../../../features/events'
import {
  grant,
  loadUsers,
  revoke,
  roles,
  saveUser,
  type Account,
} from '../../../features/users/api/management'
import { Editor, Choice, Search } from '../shared/Editor'
import { Section } from '../shared/Section'

function RoleFields({ events, assign = false }: { events: LabEvent[]; assign?: boolean }) {
  const [role, setRole] = useState('STUDENT')
  return (
    <>
      <label>
        Роль
        <select
          name="roleCode"
          value={role}
          onChange={(event) => setRole(event.target.value)}
        >
          {Object.entries(roles).map(([code, name]) => (
            <option
              key={code}
              value={code}
            >
              {name}
            </option>
          ))}
        </select>
      </label>
      {role === 'EVENT_CURATOR' && (
        <label>
          Мероприятие
          <select
            required
            name="eventId"
          >
            <option value="">Выберите мероприятие</option>
            {events.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {assign && (
        <label>
          Начало действия
          <input
            type="date"
            name="validFrom"
          />
        </label>
      )}
      <label>
        Срок действия до
        <input
          type="date"
          name="validUntil"
          required={role === 'EVENT_CURATOR'}
        />
      </label>
    </>
  )
}
function UserFields({ user, events }: { user?: Account; events: LabEvent[] }) {
  return (
    <>
      <label>
        Имя и фамилия
        <input
          required
          name="fullName"
          maxLength={255}
          defaultValue={user?.name}
        />
      </label>
      {!user && (
        <>
          <label>
            Почта
            <input
              type="email"
              name="email"
              required
              autoComplete="off"
              maxLength={255}
            />
          </label>
          <label>
            Пароль
            <input
              type="password"
              name="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
            />
          </label>
          <RoleFields events={events} />
        </>
      )}
      <label>
        Телефон или Telegram
        <input
          name="phoneOrTelegram"
          maxLength={150}
          defaultValue={user?.contact}
        />
      </label>
      <Choice
        name="isTrusted"
        checked={user?.trusted}
      >
        Доверенный пользователь
      </Choice>
      {user && (
        <Choice
          name="isActive"
          checked={user.active}
        >
          Вход разрешён
        </Choice>
      )}
    </>
  )
}
export function Users({ admin, events }: { admin: boolean; events: LabEvent[] }) {
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('')
  return (
    <Section
      title="Пользователи"
      load={loadUsers}
    >
      {(users, reload) => {
        const visible = users.filter(
          (user) =>
            (!role || user.roles.some((entry) => entry.code === role)) &&
            [user.name, user.email, user.contact]
              .join(' ')
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        )
        return (
          <>
            <div className="admin-actions">
              <Search
                label="Имя, почта или телефон"
                value={query}
                setValue={setQuery}
              />
              <label className="staff-form">
                <span className="sr-only">Роль</span>
                <select
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                >
                  <option value="">Все роли</option>
                  {Object.entries(roles).map(([code, name]) => (
                    <option
                      key={code}
                      value={code}
                    >
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              {admin && (
                <Editor
                  title="Добавить пользователя"
                  save={(form) => saveUser(form)}
                  onSaved={reload}
                >
                  <UserFields events={events} />
                </Editor>
              )}
            </div>
            {!visible.length && <p>Пользователи не найдены.</p>}
            {visible.map((user) => (
              <article
                className="admin-record"
                key={user.id}
              >
                <div className="admin-actions">
                  <div className="grow">
                    <h2>{user.name}</h2>
                    <p>
                      {user.email} {user.contact}
                    </p>
                    {!user.active && <strong>Вход закрыт</strong>}{' '}
                    {user.trusted && <strong>Доверенный пользователь</strong>}
                  </div>
                  {admin && (
                    <>
                      <Editor
                        title={'Изменить профиль: ' + user.name}
                        trigger="Изменить"
                        save={(form) => saveUser(form, user)}
                        onSaved={reload}
                      >
                        <UserFields
                          user={user}
                          events={events}
                        />
                      </Editor>
                      <Editor
                        title={'Назначить роль: ' + user.name}
                        trigger="Назначить роль"
                        save={(form) => grant(user.id, form)}
                        onSaved={reload}
                      >
                        <RoleFields
                          events={events}
                          assign
                        />
                      </Editor>
                    </>
                  )}
                </div>
                {user.roles.map((entry) => {
                  const name = roles[entry.code] ?? entry.code
                  return (
                    <div
                      key={entry.id}
                      className="admin-actions border-t border-line pt-3"
                    >
                      <p className="grow">
                        {name}{' '}
                        {entry.eventId && events.find((item) => item.id === entry.eventId)?.name} с{' '}
                        {new Date(entry.from).toLocaleDateString('ru', { timeZone: 'UTC' })}{' '}
                        {entry.until &&
                          'по ' +
                            new Date(entry.until).toLocaleDateString('ru', { timeZone: 'UTC' })}
                      </p>
                      {admin && (
                        <Editor
                          title="Снять роль?"
                          trigger="Снять роль"
                          submit="Снять роль"
                          save={() => revoke(user.id, entry.id)}
                          onSaved={reload}
                        >
                          <p>
                            {user.name} потеряет права для роли «{name}».
                          </p>
                        </Editor>
                      )}
                    </div>
                  )
                })}
                {!user.roles.length && <p>Ролей нет</p>}
              </article>
            ))}
          </>
        )
      }}
    </Section>
  )
}
