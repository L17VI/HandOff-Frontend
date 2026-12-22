import { api, apiRoot } from '../../../shared/api/client'
import { record, str } from '../../../shared/api/decode'
export function subscribe(refresh: () => void) {
  if (typeof EventSource === 'undefined') {
    const timer = window.setInterval(refresh, 60000)
    return () => window.clearInterval(timer)
  }
  let source: EventSource | undefined
  let stopped = false
  let timer: number | undefined
  let delay = 2000
  function retry() {
    if (stopped) {
      return
    }
    timer = window.setTimeout(connect, delay)
    delay = Math.min(delay * 2, 60000)
  }
  async function connect() {
    try {
      const ticket = str(record(await api('/notifications/stream-ticket', 'POST')).ticket)
      if (stopped) {
        return
      }
      const stream = new EventSource(
        apiRoot + '/notifications/stream?' + new URLSearchParams({ ticket }),
      )
      source = stream
      stream.onopen = () => {
        delay = 2000
        refresh()
      }
      stream.addEventListener('notification', () => {
        if (!stopped) {
          refresh()
          window.dispatchEvent(new Event('handoff:notification'))
        }
      })
      stream.onerror = () => {
        stream.close()
        source = undefined
        retry()
      }
    } catch {
      retry()
    }
  }
  void connect()
  const fallback = window.setInterval(() => {
    if (source?.readyState !== EventSource.OPEN && !document.hidden) {
      refresh()
    }
  }, 60000)
  return () => {
    stopped = true
    source?.close()
    window.clearTimeout(timer)
    window.clearInterval(fallback)
  }
}
