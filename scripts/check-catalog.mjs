// Проверка собранного интерфейса: npm run build && node scripts/check-catalog.mjs
// Нужен установленный Chrome или Edge. Зависимости не требуются.
import { createTestApi } from './test-api.mjs'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
assert(existsSync(path.join(root, 'index.html')), 'Сначала выполните npm run build')
const chromePath = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe'),
].find((file) => file && existsSync(file))
assert(chromePath, 'Chrome/Edge не найден. Укажите CHROME_PATH')
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
}
const testApi = createTestApi()
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api/v1/')) {
    return testApi.handle(req, res)
  }
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  const file = path.resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`)
  if (!file.startsWith(root) || !existsSync(file)) {
    res.writeHead(404)
    res.end()
    return
  }
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream')
  res.end(readFileSync(file))
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const profile = mkdtempSync(path.join(tmpdir(), 'handoff-check-'))
const browser = spawn(
  chromePath,
  [
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { windowsHide: true, stdio: 'ignore' },
)
let socket
try {
  const portFile = path.join(profile, 'DevToolsActivePort')
  for (let i = 0; !existsSync(portFile) && i < 100; i++) {
    await delay(100)
  }
  const port = readFileSync(portFile, 'utf8').split('\n')[0]
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  socket = new WebSocket(targets.find((target) => target.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    socket.onopen = resolve
    socket.onerror = reject
  })
  let id = 0
  const pending = new Map()
  const runtimeErrors = []
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.method === 'Runtime.exceptionThrown') {
      runtimeErrors.push(message.params.exceptionDetails)
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      runtimeErrors.push(message.params.args)
    }
    if (pending.has(message.id)) {
      pending.get(message.id)(message)
      pending.delete(message.id)
    }
  }
  async function send(method, params = {}) {
    const requestId = ++id
    const result = new Promise((resolve) => pending.set(requestId, resolve))
    socket.send(JSON.stringify({ id: requestId, method, params }))
    const reply = await result
    assert(!reply.error, JSON.stringify(reply.error))
    return reply.result
  }
  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    })
    assert(!result.exceptionDetails, JSON.stringify(result.exceptionDetails))
    return result.result.value
  }
  const click = async (selector) => {
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`)
    await delay(80)
    const markupErrors = await evaluate(`(() => {
      const ids = [...document.querySelectorAll('[id]')].map(element => element.id)
      const duplicateIds = ids.filter((value, index) => ids.indexOf(value) !== index)
      const nestedControls = [...document.querySelectorAll('button button, button a, a button, a a, form form, label label')]
        .map(element => element.outerHTML.slice(0, 180))
      return { duplicateIds, nestedControls }
    })()`)
    assert.deepEqual(
      markupErrors,
      { duplicateIds: [], nestedControls: [] },
      'Некорректная HTML-вложенность или повторяющиеся id',
    )
  }
  const address = server.address()
  await send('Runtime.enable')
  await send('Page.navigate', { url: `http://127.0.0.1:${address.port}` })
  for (
    let i = 0;
    i < 100 && !(await evaluate('Boolean(document.querySelector(".login-page"))'));
    i++
  ) {
    await delay(100)
  }
  for (const width of [1440, 1024, 820, 768, 390, 320]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    })
    assert(
      await evaluate('document.documentElement.scrollWidth <= innerWidth'),
      `Переполнение входа при ${width}px`,
    )
    if (process.argv.includes('--screenshots') && [1440, 390].includes(width)) {
      const screenshot = await send('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: true,
      })
      writeFileSync(
        path.join(tmpdir(), `handoff-login-${width}.png`),
        Buffer.from(screenshot.data, 'base64'),
      )
    }
  }
  async function waitFor(selector) {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (await evaluate('Boolean(document.querySelector(' + JSON.stringify(selector) + '))')) {
        return
      }
      await delay(75)
    }
    console.log(
      await evaluate(
        '[location.hash,document.activeElement.tagName,document.querySelector("dialog[open]")?.ariaLabel,document.querySelector("[role=alert]")?.innerText]',
      ),
    )
    throw new Error('Не найден ' + selector)
  }
  async function fill(selector, value) {
    await evaluate(`(()=>{
 const input=document.querySelector(${JSON.stringify(selector)})
 Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input),'value').set.call(input,${JSON.stringify(value)})
 input.dispatchEvent(new Event(input.tagName==='SELECT'?'change':'input',{bubbles:true}))
 })()`)
  }
  async function route(hash, selector) {
    await evaluate('location.hash=' + JSON.stringify(hash))
    await waitFor(selector)
  }
  async function layout() {
    for (const width of [1440, 390, 320]) {
      await send('Emulation.setDeviceMetricsOverride', {
        width,
        height: 900,
        deviceScaleFactor: 1,
        mobile: false,
      })
      await delay(50)
      assert(
        await evaluate('document.documentElement.scrollWidth<=innerWidth'),
        'Переполнение ' + width + ' ' + (await evaluate('location.hash')),
      )
    }
  }
  await evaluate('document.querySelector("[name=email]").focus()')
  for (const type of ['keyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', {
      type,
      key: 'Tab',
      code: 'Tab',
      windowsVirtualKeyCode: 9,
    })
  }
  assert.equal(await evaluate('document.activeElement.name'), 'password')
  await click('.login-form button[type=button]')
  await layout()
  await fill('[name=email]', 'student@example.org')
  await click('.login-submit')
  await waitFor('.login-content [role=status]')
  assert(testApi.calls.some((call) => call.path === '/auth/password-reset/request'))
  await click('.login-content button')
  await waitFor('[name=password]')
  await fill('[name=email]', 'student@example.org')
  await fill('[name=password]', 'rate-limit')
  await click('.login-submit')
  assert(
    await evaluate(
      'document.querySelector(".login-notice").textContent.includes("Слишком много попыток")',
    ),
  )
  await fill('[name=password]', 'invalid')
  await click('.login-submit')
  await waitFor('.login-notice:not(:empty)')
  await fill('[name=password]', 'test')
  await click('.login-submit')
  await waitFor('.equipment-card')
  assert.equal(testApi.refreshCount, 1)
  await layout()
  await click('.equipment-card-link')
  const busyDay = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  await waitFor('.calendar-day[data-date="' + busyDay + '"]:disabled')
  await waitFor('.add-to-request:enabled')
  await layout()
  await click('.add-to-request')
  await click('.checkout-link')
  await waitFor('.request-actions button:enabled')
  await layout()
  await fill('#request-location', 'Студия')
  await fill('#request-comment', 'error')
  await fill('.request-field label select', '2')
  await click('.request-actions button')
  await waitFor('.equipment-error')
  assert.equal(
    await evaluate('document.querySelector(".equipment-error").textContent'),
    'Период занят',
  )
  await fill('#request-comment', 'Съёмка')
  await click('.request-actions button')
  await waitFor('.request-sent-actions')
  const creation = testApi.calls.findLast(
    (call) => call.path === '/requests' && call.method === 'POST',
  )
  assert.equal(creation.body.taskTypeId, 2)
  assert.deepEqual(creation.body.items, [{ modelId: 7, quantity: 1 }])
  await send('Page.reload')
  await waitFor('.request-sent-actions')
  assert.equal(testApi.refreshCount, 2)
  await route('/requests/11', '.request-detail-actions button')
  await click('.request-detail-actions button')
  await click('dialog[open] button[type=submit]')
  await waitFor('.status-cancelled')
  await route('/requests/10', '.status-approved')
  await click('.request-detail-actions .request-primary')
  await click('dialog[open] [name=complete]')
  await click('dialog[open] button[type=submit]')
  await waitFor('.status-issued')
  await click('.request-detail-actions button')
  await fill('[name=requestedEnd]', '2027-01-07')
  await fill('[name=reason]', 'Монтаж')
  await click('dialog[open] button[type=submit]')
  await waitFor('.extension-pending')
  await click('.return-equipment-link')
  await waitFor('.return-equipment-page')
  await layout()
  await click('.return-form-actions button')
  await waitFor('.return-form-error')
  await click('.add-issue')
  await fill('[name=photos]', 'https://example.org/photo.jpg')
  await evaluate(
    `(()=>{const transfer=new DataTransfer();transfer.items.add(new File(['test'],'test.png',{type:'image/png'}));document.querySelector('[name=photoFiles-0]').files=transfer.files})()`,
  )
  await fill('#return-issue', 'Потеря')
  await click('.add-issue')
  await fill('fieldset:nth-of-type(2) [name=issueType]', 'DAMAGE')
  await fill('fieldset:nth-of-type(2) [name=description]', 'Царапина')
  await layout()
  await click('.return-form-actions button')
  await waitFor('.status-dispute')
  await waitFor('.return-report-panel a[href="https://example.org/photo.jpg"]')
  assert(await evaluate('document.body.innerText.includes("B42")'))
  assert(testApi.calls.some((call) => call.path === '/files/photos' && call.body.file))
  assert(testApi.calls.some((call) => call.path === '/notifications/stream'))
  await waitFor('.request-history p')
  assert(
    await evaluate(
      'document.querySelector(".request-history").textContent.includes("Автор заявки")',
    ),
  )
  const report = testApi.calls.find((call) => call.path === '/requests/10/return')
  assert.deepEqual(report.body, {
    hasIssues: true,
    issues: [
      {
        unitId: 71,
        issueType: 'OTHER',
        description: 'Потеря',
        photoUrls: ['https://example.org/photo.jpg', '/api/v1/files/photos/test.png'],
      },
      { unitId: 71, issueType: 'DAMAGE', description: 'Царапина' },
    ],
  })
  await route('/events', '.events-page')
  await layout()
  await route('/notifications', '.mark-all-read:enabled')
  await click('.mark-all-read')
  await waitFor('.mark-all-read:disabled')
  await route('/profile', '.profile-logout')
  await click('.profile-logout')
  await click('dialog[open] .account-primary')
  await waitFor('.login-page')
  assert(await evaluate('!sessionStorage.getItem("handoff:refresh")'))
  async function loginStaff(name) {
    await fill('[name=email]', name + '@example.org')
    await fill('[name=password]', 'test')
    await click('.login-submit')
    await waitFor('.staff-row')
  }
  async function logoutStaff() {
    await route('/profile', '.profile-logout')
    await click('.profile-logout')
    await click('dialog[open] .account-primary')
    await waitFor('.login-page')
  }
  await loginStaff('curator')
  await route('/staff/notifications', '[name=notification-filter]')
  await layout()
  await route('/staff/returns', '[name=handover-view]')
  await layout()
  await route('/staff/requests', '.staff-row')
  await click('.staff-page details summary')
  await fill('.staff-page details input[type=date]', '2099-01-01')
  assert.equal(await evaluate('document.querySelectorAll(".staff-row").length'), 0)
  await click('.staff-page details button')
  await waitFor('.staff-row')
  await layout()
  await click('.staff-row[href="#/requests/12"]')
  await waitFor('.staff-page .status-pending')
  await layout()
  await click('.staff-page .request-primary')
  await click('[name=manual]')
  await waitFor('[name=unit-7]')
  await click('[name=unit-7]')
  await click('dialog[open] button[type=submit]')
  await waitFor('.staff-page .status-approved')
  assert(
    testApi.calls.some((call) => call.path === '/requests/12/approve' && call.method === 'POST'),
  )
  assert.deepEqual(
    testApi.calls.find((call) => call.path === '/requests/12/approve').body.unitAssignments,
    [{ requestItemId: 21, unitIds: [71] }],
  )
  await route('/staff/events/4', '.staff-page .admin-actions')
  assert.equal(
    await evaluate('document.querySelectorAll(".staff-page .admin-actions > button").length'),
    1,
  )
  await click('.staff-page .admin-actions > button')
  await click('dialog[open] button[type=submit]')
  await waitFor('.staff-page .admin-catalog-groups')
  assert(testApi.calls.some((call) => call.path === '/events/4/archive'))
  await route('/admin/users', '.admin-record')
  assert(!(await evaluate('document.querySelector(".management button.request-primary")')))
  await logoutStaff()
  await loginStaff('event')
  assert.equal(await evaluate('document.querySelectorAll(".staff-row").length'), 1)
  assert.equal(await evaluate('document.querySelector(".staff-row").hash'), '#/requests/13')
  await route('/requests/12', '.staff-page [role=status]')
  assert(!(await evaluate('document.querySelector(".staff-page .request-primary")')))
  await logoutStaff()
  await loginStaff('admin')
  await route('/events', '.staff-page .request-primary')
  await click('.staff-page .request-primary')
  await waitFor('dialog[open] input[name=title]')
  await layout()
  await evaluate('document.querySelector("dialog[open] .icon-button").focus()')
  await evaluate(
    'document.activeElement.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",code:"Escape",bubbles:true,cancelable:true}))',
  )
  await waitFor('body:not(:has(dialog[open]))')

  await click('.staff-page .request-primary')
  await fill('dialog[open] [name=title]', 'Монтаж')
  await fill('dialog[open] [name=startDate]', '2028-04-15T10:15')
  await fill('dialog[open] [name=endDate]', '2028-04-15T11:30')
  await click('dialog[open] button[type=submit]')
  await waitFor('.staff-page:not(:has(dialog[open]))')
  assert.equal(
    testApi.calls.find((call) => call.path === '/events' && call.method === 'POST').body.startDate,
    '2028-04-15T10:15:00Z',
  )
  await route('/staff/events/4', '.staff-page .admin-actions')
  await click('.staff-page .admin-actions button:nth-of-type(2)')
  await click('dialog[open] button[type=submit]')
  await waitFor('dialog[open] [role=alert]')
  await click('dialog[open] .icon-button')
  await route('/staff/events/88', '.staff-page .admin-actions')
  await click('.staff-page .admin-actions button:nth-of-type(2)')
  await click('dialog[open] button[type=submit]')
  await waitFor('.staff-page .admin-catalog-groups')
  assert(testApi.calls.some((call) => call.path === '/events/88' && call.method === 'DELETE'))
  async function adminPage(id) {
    await route('/admin/' + id, '.admin-nav [aria-current][href="#/admin/' + id + '"]')
    await waitFor('.admin-record')
    await layout()
  }
  async function saveForm(selector, fields, method, path) {
    const from = testApi.calls.length
    await click(selector)
    await waitFor('dialog[open] form')
    for (const [name, value] of Object.entries(fields)) {
      await fill('dialog[open] [name=' + name + ']', value)
    }
    await click('dialog[open] button[type=submit]')
    await waitFor('.management [role=status]')
    const call = testApi.calls
      .slice(from)
      .find((entry) => entry.method === method && entry.path === path)
    assert(call, method + ' ' + path)
    return call.body
  }
  const create = '.management .request-primary'
  const edit = '.admin-record .request-secondary'
  await adminPage('overview')
  await waitFor('.admin-metric')
  await click('.admin-metric')
  await waitFor('dialog[open]')
  await layout()
  await click('dialog[open] .icon-button')
  await adminPage('users')
  await saveForm(
    create,
    { fullName: 'Новый студент', email: 'new@example.org', password: 'ExamplePass19' },
    'POST',
    '/users',
  )
  await saveForm(edit, { fullName: 'Изменённый профиль' }, 'PATCH', '/users/3')
  const grant = await saveForm(
    '.admin-record .admin-actions button:nth-of-type(2)',
    { roleCode: 'EVENT_CURATOR', eventId: '4', validUntil: '2030-01-01' },
    'POST',
    '/users/3/roles',
  )
  assert.equal(grant.eventId, 4)
  await saveForm(
    '.admin-record .admin-actions:last-child button',
    {},
    'DELETE',
    '/users/3/roles/18',
  )
  await adminPage('models')
  await saveForm(create, { name: 'Камера', categoryId: '5' }, 'POST', '/equipment-models')
  const model = await saveForm(edit, { brand: 'Модель' }, 'PUT', '/equipment-models/7')
  assert.deepEqual(model.allowedTaskTypeIds, [2])
  assert.deepEqual(model.specs, { zoom: 3, ports: ['USB', 'HDMI'] })
  assert.equal(model.minAdvanceHoursOverride, 0)
  assert.equal(model.maxBookingDaysOverride, 14)
  await saveForm(
    '.admin-record > div:last-child .request-secondary',
    {},
    'POST',
    '/equipment-models/7/archive',
  )
  await adminPage('archive')
  await saveForm(edit, {}, 'POST', '/equipment-models/8/unarchive')
  await adminPage('units')
  await click('[name=inventory-group][value=blocked]')
  assert.equal(await evaluate('document.querySelectorAll(".admin-record").length'), 0)
  await click('[name=inventory-group][value=all]')
  await waitFor('.admin-record')

  await saveForm(
    create,
    { inventoryNumber: 'INV-72', modelId: '7', locationId: '6' },
    'POST',
    '/equipment-units',
  )
  await saveForm(edit, { conditionStatus: 'IN_REPAIR' }, 'PUT', '/equipment-units/71')
  await adminPage('categories')
  await saveForm(create, { name: 'Свет', code: 'LIGHT' }, 'POST', '/categories')
  await saveForm(edit, { name: 'Видео' }, 'PUT', '/categories/5')
  await saveForm(
    '.management .admin-actions > button:nth-of-type(2)',
    { name: 'Проверка', code: 'TEST' },
    'POST',
    '/task-types',
  )
  await saveForm(
    '.admin-record:last-child .request-secondary',
    { name: 'Кино' },
    'PUT',
    '/task-types/2',
  )
  await saveForm(
    '.admin-record:last-child .admin-actions button:nth-of-type(2)',
    {},
    'DELETE',
    '/task-types/2',
  )
  await saveForm(
    '.admin-record .admin-actions button:nth-of-type(2)',
    {},
    'DELETE',
    '/categories/5',
  )
  await adminPage('recommendations')
  await saveForm(create, { sourceModelId: '7', target: '9' }, 'POST', '/recommendations')
  await saveForm(edit, {}, 'DELETE', '/recommendations/16')
  await adminPage('storage')
  await saveForm(create, { room: '101' }, 'POST', '/storage-locations')
  await saveForm(edit, { sector: 'А' }, 'PUT', '/storage-locations/6')
  await adminPage('settings')
  const setting = await saveForm(
    edit,
    { settingValue: '10' },
    'PATCH',
    '/settings/default_max_booking_days',
  )
  assert.equal(setting.settingValue, '10')
  await click('.admin-record:last-child .request-secondary')
  await waitFor('dialog[open] button[aria-label^="Ниже"]')
  await click('dialog[open] button[aria-label^="Ниже"]')
  await layout()
  await click('dialog[open] button[type=submit]')
  await waitFor('.management:not(:has(dialog[open]))')
  assert.equal(
    testApi.calls.find((call) => call.path === '/settings/task_type_priority_order').body
      .settingValue,
    'TEST,PHOTO',
  )
  await logoutStaff()
  assert(
    testApi.calls.some(
      (call) => call.path === '/auth/logout' && call.body.refreshToken === 'test-session',
    ),
  )
  await loginStaff('admin')
  await route('/profile', '.profile-logout')
  await click('.profile-actions button:has(+ dialog[aria-label="Смена пароля"])')
  await waitFor('dialog[open] [name=currentPassword]')
  await layout()
  await fill('[name=currentPassword]', 'old-test')
  await fill('[name=newPassword]', 'new-test-password')
  await fill('[name=repeatPassword]', 'new-test-password')
  await click('dialog[open] button[type=submit]')
  await waitFor('.login-page')
  assert(testApi.calls.some((call) => call.path === '/users/me/change-password'))
  await send('Page.navigate', {
    url: `http://127.0.0.1:${address.port}/?reset=1#/reset-password?token=sample`,
  })
  await waitFor('[name=newPassword]')
  await layout()
  assert(await evaluate('!location.href.includes("sample")'))
  await fill('[name=newPassword]', 'new-test-password')
  await fill('[name=repeatPassword]', 'new-test-password')
  await click('button[type=submit]')
  await waitFor('main [role=status]')
  assert(
    testApi.calls.some(
      (call) => call.path === '/auth/password-reset/confirm' && call.body.token === 'sample',
    ),
  )
  assert.deepEqual(runtimeErrors, [])
  console.log(
    'PASS: вход, refresh, каталог, заявка, ошибка, отмена, выдача, продление, возврат, события, уведомления, куратор, ограничение по мероприятию, администратор, выход',
  )
} finally {
  socket?.close()
  if (process.platform === 'win32') {
    await new Promise((resolve) =>
      spawn('taskkill', ['/PID', String(browser.pid), '/T', '/F'], {
        windowsHide: true,
        stdio: 'ignore',
      }).on('exit', resolve),
    )
  } else {
    browser.kill()
  }
  server.close()
}
