import { useState } from 'react'

export type DemoRole = 'student' | 'curator' | 'admin'

const sessionKey = 'handoff:demo-session'

function readDemoSession() {
  try {
    const role = sessionStorage.getItem(sessionKey)
    return role === 'student' || role === 'admin' || role === 'curator' ? role : null
  } catch {
    return null
  }
}

export function useDemoSession() {
  const [role, setRole] = useState(readDemoSession)

  function signIn(role: DemoRole) {
    try {
      sessionStorage.setItem(sessionKey, role)
    } catch {
      // При недоступном хранилище демосеанс работает до обновления страницы.
    }
    window.location.hash =
      role === 'admin' ? '/admin' : role === 'curator' ? '/staff/requests' : '/'
    setRole(role)
  }

  function signOut() {
    try {
      sessionStorage.removeItem(sessionKey)
    } catch {
      // Состояние React сбрасывается и без браузерного хранилища.
    }
    window.location.hash = '/login'
    setRole(null)
  }

  return { role, signIn, signOut }
}
