export const apiRoot = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '')
const key = 'handoff:refresh'
let access = ''
let generation = 0
let refreshing: Promise<void> | undefined

export function hasSession() {
  try {
    return Boolean(sessionStorage.getItem(key))
  } catch {
    return false
  }
}

async function revoke(refreshToken: string) {
  const version = generation
  try {
    const response = await fetch(apiRoot + '/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      keepalive: true,
    })
    if (response.ok) {
      return
    }
  } catch {
    // Локальный сеанс уже завершён, даже если сервер недоступен.
  }
  if (version === generation && !access) {
    window.dispatchEvent(new Event('handoff:logout-failed'))
  }
}
export function signOut() {
  const refreshToken = sessionStorage.getItem(key)
  clearSession()
  if (refreshToken) {
    void revoke(refreshToken)
  }
}
export function clearSession(redirect = true) {
  generation++
  refreshing = undefined
  access = ''
  sessionStorage.removeItem(key)
  if (redirect) {
    window.location.hash = '/login'
  }
  window.dispatchEvent(new Event('handoff:logout'))
}

export function message(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось выполнить запрос.'
}

async function send(path: string, method: string, body?: unknown, token?: string) {
  const version = generation
  let response: Response
  try {
    response = await fetch(apiRoot + path, {
      method,
      headers: {
        ...(token && { Authorization: 'Bearer ' + token }),
        ...(body !== undefined &&
          !(body instanceof FormData) && { 'Content-Type': 'application/json' }),
      },
      body: body instanceof FormData ? body : JSON.stringify(body),
    })
  } catch {
    throw new Error('Сервер недоступен. Проверьте подключение и повторите попытку.')
  }
  if (response.status === 429) {
    throw new Error('Слишком много попыток. Подождите немного и попробуйте снова.')
  }
  if (response.status === 413) {
    throw new Error('Файл слишком большой. Выберите фото меньшего размера.')
  }
  const data: unknown = await response.json().catch(() => null)
  if (response.ok && data === null && response.status !== 204) {
    throw new Error('Сервер не вернул данные. Проверьте адрес API.')
  }
  if (version !== generation) {
    if (
      path === '/auth/refresh' &&
      response.ok &&
      data &&
      typeof data === 'object' &&
      'refreshToken' in data &&
      typeof data.refreshToken === 'string'
    ) {
      void revoke(data.refreshToken)
    }
    throw new Error('Сеанс завершён.')
  }
  return { response, data }
}

async function authorize(path: string, body: unknown) {
  const { response, data } = await send('/auth/' + path, 'POST', body)
  if (!response.ok) {
    if (path === 'refresh' && [400, 401, 403].includes(response.status)) {
      clearSession()
    }
    throw new Error(
      response.status === 401 ? 'Проверьте почту и пароль.' : 'Не удалось войти. Попробуйте позже.',
    )
  }
  if (
    !data ||
    typeof data !== 'object' ||
    !('accessToken' in data) ||
    typeof data.accessToken !== 'string' ||
    !('refreshToken' in data) ||
    typeof data.refreshToken !== 'string'
  ) {
    throw new Error('Сервер не вернул данные для входа.')
  }
  try {
    sessionStorage.setItem(key, data.refreshToken)
  } catch {
    throw new Error('Для входа разрешите сайту сохранять данные в браузере.')
  }
  access = data.accessToken
}

export function login(email: string, password: string) {
  return authorize('login', { email, password })
}

function refresh() {
  if (!refreshing) {
    const version = generation
    refreshing = authorize('refresh', { refreshToken: sessionStorage.getItem(key) }).finally(() => {
      if (version === generation) {
        refreshing = undefined
      }
    })
  }
  return refreshing
}

export async function api(path: string, method = 'GET', body?: unknown) {
  if (!access) {
    await refresh()
  }
  const token = access
  let result = await send(path, method, body, token)
  if (result.response.status === 401) {
    if (access === token) {
      await refresh()
    }
    result = await send(path, method, body, access)
    if (result.response.status === 401) {
      clearSession()
    }
  }
  const { response, data } = result
  if (!response.ok) {
    if (response.status === 403) {
      throw new Error('Для этого действия не хватает прав.')
    }
    if (
      response.status < 500 &&
      data &&
      typeof data === 'object' &&
      'message' in data &&
      typeof data.message === 'string'
    ) {
      if (/[а-яё]/i.test(data.message)) {
        throw new Error(data.message)
      }
      const detail = data.message.toLowerCase()
      if (response.status === 409 && method === 'DELETE') {
        throw new Error(
          'Запись используется. Сначала уберите связанные с ней данные или отправьте её в архив, если это возможно.',
        )
      }
      if (response.status === 409 && path.endsWith('/archive')) {
        throw new Error(
          'Есть связанные записи. Проверьте активные бронирования и экземпляры оборудования.',
        )
      }
      if (path === '/files/photos') {
        throw new Error('Не удалось загрузить фото. Проверьте размер и формат файла.')
      }
      if (detail.includes('current password is incorrect')) {
        throw new Error('Проверьте текущий пароль.')
      }
      if (detail.includes('must differ')) {
        throw new Error('Новый пароль должен отличаться от текущего.')
      }
      if (detail.includes('email') && detail.includes('already')) {
        throw new Error('Эта почта уже занята.')
      }
      if (detail.includes('inventory') && detail.includes('already')) {
        throw new Error('Этот инвентарный номер уже используется.')
      }
      if (detail.includes('available') || detail.includes('overlap')) {
        throw new Error('Недостаточно свободной техники на выбранные даты.')
      }
      if (detail.includes('advance')) {
        throw new Error('Выберите более позднюю дату получения с учётом срока подачи заявки.')
      }
      if (detail.includes('maximum booking') || detail.includes('max booking')) {
        throw new Error('Сократите срок бронирования.')
      }
      if (response.status === 404) {
        throw new Error('Запись не найдена. Обновите список.')
      }
      if (response.status === 409) {
        throw new Error('Действие недоступно. Обновите данные и проверьте состояние записи.')
      }
      throw new Error('Сервер отклонил запрос. Проверьте введённые данные.')
    }
    throw new Error('Ошибка сервера. Повторите попытку позже.')
  }
  return data
}

export async function resetPassword(
  payload: { email: string } | { token: string; newPassword: string },
) {
  const confirm = 'token' in payload
  const { response } = await send(
    '/auth/password-reset/' + (confirm ? 'confirm' : 'request'),
    'POST',
    payload,
  )
  if (!response.ok) {
    throw new Error(
      confirm
        ? 'Проверьте пароль или запросите новую ссылку.'
        : 'Не удалось отправить запрос. Попробуйте позже.',
    )
  }
}
