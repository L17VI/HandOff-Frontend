import { PasswordForm } from '../../features/auth/PasswordForm'
import { userRoleLabels, type UserProfile } from '../../features/users'

import { Icon } from '../../shared/ui/Icon'
import { Modal } from '../../shared/ui/Modal'
import { PageHeading } from '../../shared/ui/PageHeading'

export function ProfilePage({
  user,
  onLogout,
  switchView,
  personal,
  hasDraft,
}: {
  user: UserProfile
  onLogout: () => void
  switchView: () => void
  personal?: boolean
  hasDraft?: boolean
}) {
  return (
    <div className="profile-page">
      <PageHeading
        title="Профиль"
        description="Данные учётной записи."
      />
      <section
        className="profile-panel"
        aria-labelledby="profile-name"
      >
        <div className="profile-identity">
          <span
            className="profile-avatar"
            aria-hidden="true"
          >
            {user.initials}
          </span>
          <div>
            <h2 id="profile-name">{user.name}</h2>
            <p>Лаборатория цифрового искусства</p>
          </div>
        </div>
        <dl className="profile-details">
          <div>
            <dt>Электронная почта</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Роль</dt>
            <dd>
              {user.trusted && user.role === 'student'
                ? 'Доверенный студент'
                : userRoleLabels[user.role]}
            </dd>
          </div>
        </dl>
        <div className="profile-account-note">
          <Icon name="info" />
          <p>
            Учётную запись выдаёт лаборатория. Чтобы изменить имя или роль, обратитесь к
            администратору.
          </p>
        </div>
        <div className="profile-actions">
          {user.role !== 'student' &&
            user.canBook &&
            (hasDraft ? (
              <Modal
                title="Перейти в рабочий кабинет?"
                trigger="Рабочий кабинет"
                triggerClassName="account-secondary"
              >
                <p>При переходе черновик заявки исчезнет.</p>
                <button
                  className="account-primary"
                  type="button"
                  onClick={switchView}
                >
                  Перейти
                </button>
              </Modal>
            ) : (
              <button
                className="account-secondary"
                type="button"
                onClick={switchView}
              >
                {personal ? 'Рабочий кабинет' : 'Забронировать для себя'}
              </button>
            ))}
          <Modal
            title="Смена пароля"
            trigger="Изменить пароль"
            triggerClassName="account-secondary"
          >
            <PasswordForm mode="change" />
          </Modal>
          <Modal
            title="Выйти из аккаунта?"
            trigger={
              <>
                <Icon name="logout" />
                Выйти
              </>
            }
            triggerClassName="account-secondary profile-logout"
          >
            <p className="account-help">
              Вы вернётесь на экран входа. Несохранённый черновик исчезнет.
            </p>
            <div className="account-dialog-actions">
              <button
                type="button"
                className="account-primary"
                onClick={onLogout}
              >
                Выйти
              </button>
              <form method="dialog">
                <button
                  type="submit"
                  className="account-secondary"
                >
                  Остаться
                </button>
              </form>
            </div>
          </Modal>
        </div>
      </section>
    </div>
  )
}
