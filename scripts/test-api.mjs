export function createTestApi() {
  const equipment = {
    id: 7,
    name: 'Камера',
    specs: { zoom: 3, ports: ['USB', 'HDMI'] },
    category: { id: 5, code: 'CAMERA', name: 'Камеры' },
    isBookingBlocked: false,
    effectiveMaxBookingDays: 14,
    effectiveMinAdvanceHours: 0,
    recommendations: [
      {
        id: 16,
        sourceType: 'MODEL',
        recommendedModelId: 9,
        recommendedModelName: 'Кабель',
        recommendedQuantity: 1,
        isMandatoryHint: false,
      },
    ],
    storageSectors: ['А'],
    bookable: true,
    availableUnitsCount: 2,
    allowedTaskTypes: [{ id: 2, code: 'PHOTO', name: 'Съёмка' }],
  }
  const location = { id: 6, locationType: 'AUDITORIUM', room: 'Студия' }
  const unit = {
    id: 71,
    modelId: 7,
    modelName: 'Камера',
    inventoryNumber: 'INV-71',
    conditionStatus: 'WORKING',
    storageLocation: location,
    requiresUniversityPass: false,
    ownerInfo: 'UNIVERSITY',
    isBookingBlocked: false,
  }
  const user = {
    id: 3,
    fullName: 'Тестовый Студент',
    email: 'student@example.org',
    isTrusted: false,
    isActive: true,
    roles: [{ id: 18, code: 'STUDENT', validFrom: '2026-01-01T00:00:00Z' }],
  }
  const approved = {
    id: 10,
    status: 'APPROVED',
    purpose: 'Работа',
    usageLocation: 'Студия',
    startDate: '2027-01-03',
    endDate: '2027-01-05',
    createdAt: '2027-01-01T10:00:00Z',
    items: [
      {
        id: 21,
        modelId: 7,
        modelName: equipment.name,
        quantity: 1,
        assignedUnits: [
          {
            unitId: 71,
            inventoryNumber: 'INV-71',
            storageLocation: { room: '101', boxNumber: 'B42' },
          },
        ],
      },
    ],
    extensions: [],
    returnIssues: [],
  }
  const requests = [approved]
  let role = 'STUDENT'
  const review = {
    ...approved,
    extensions: [],
    id: 12,
    status: 'PENDING',
    user: { fullName: 'Тестовый Студент', isTrusted: false },
    inQueue: false,
    requiresOwnerApproval: false,
  }
  let read = false
  let expired = true
  let refreshCount = 0
  const calls = []
  async function handle(req, res) {
    const path = req.url.split('?')[0].slice('/api/v1'.length)
    let raw = ''
    for await (const part of req) {
      raw += part
    }
    const body = raw ? JSON.parse(raw) : null
    calls.push({ path, body, method: req.method })
    function reply(value, status = 200) {
      res.writeHead(status, { 'content-type': 'application/json' })
      res.end(JSON.stringify(value))
    }
    if (path === '/auth/login') {
      role =
        body.email === 'curator@example.org'
          ? 'CURATOR'
          : body.email === 'admin@example.org'
            ? 'ADMIN'
            : body.email === 'event@example.org'
              ? 'EVENT_CURATOR'
              : 'STUDENT'
      if (body.password !== 'test') {
        return reply({}, 401)
      }
      return reply({ accessToken: 'first', refreshToken: 'test-session' })
    }
    if (path === '/auth/refresh' && body.refreshToken === 'test-session') {
      refreshCount++
      expired = false
      return reply({ accessToken: 'valid', refreshToken: 'test-session' })
    }
    if (expired || req.headers.authorization !== 'Bearer valid') {
      return reply({}, 401)
    }
    if (
      role === 'ADMIN' &&
      req.method !== 'GET' &&
      /^\/(users|categories|settings|recommendations|storage-locations|equipment-models|equipment-units)(\/|$)/.test(
        path,
      )
    ) {
      return reply({})
    }
    switch (path) {
      case '/ping':
        return reply({ status: 'UP' })
      case '/equipment-models/7': {
        const query = new URL(req.url, 'http://localhost').searchParams
        const busy = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
        if (query.get('startDate') <= busy && query.get('endDate') >= busy) {
          return reply({ ...equipment, availableUnitsCount: 0 })
        }
        return reply(equipment)
      }
      case '/equipment-units':
        return reply([unit])
      case '/categories':
        return reply([equipment.category])
      case '/users':
        return reply([user])
      case '/storage-locations':
        return reply([location])
      case '/settings':
        return reply([
          {
            settingKey: 'default_max_booking_days',
            settingValue: '14',
            description: 'Срок бронирования',
            valueType: 'INT',
          },
          {
            settingKey: 'task_type_priority_order',
            settingValue: 'PHOTO,TEST',
            valueType: 'STRING',
            description: 'Приоритет',
          },
        ])

      case '/users/me':
        return reply({
          fullName: 'Тестовый Студент',
          isTrusted: false,
          email: 'student@example.org',
          roles: [{ code: role, eventId: role === 'EVENT_CURATOR' ? 4 : null }],
        })
      case '/requests/12':
        return reply(review)
      case '/task-types':
        return reply([{ id: 2, code: 'PHOTO', name: 'Съёмка' }])
      case '/equipment-models':
        return reply(
          role === 'ADMIN'
            ? [equipment, { ...equipment, id: 9, name: 'Кабель', recommendations: [] }]
            : [equipment],
        )
      case '/events':
        if (req.method === 'POST') {
          return reply({ ...body, id: 88 })
        }
        return reply([
          {
            id: 4,
            title: 'Съёмка',
            eventType: 'INTERNAL',
            venue: 'Студия',
            startDate: '2027-01-02',
            endDate: '2027-01-03',
          },
        ])
      case '/notifications':
        return reply({
          totalPages: 1,
          items: [
            {
              id: 1,
              requestId: 11,
              title: 'Заявка',
              message: 'Получено',
              createdAt: new Date().toISOString(),
              isRead: read,
            },
          ],
        })
      case '/notifications/read-all':
        if (req.method !== 'POST') {
          return reply({}, 405)
        }
        read = true
        return reply({})
      case '/requests':
        if (req.method === 'GET') {
          if (role !== 'STUDENT') {
            return reply([review, { ...review, id: 13, event: { id: 4, title: 'Съёмка' } }])
          }
          return reply(requests)
        }
        if (body.purpose === 'error') {
          return reply({ message: 'Период занят' }, 409)
        }
        requests.unshift({
          ...body,
          id: 11,
          status: 'PENDING',
          createdAt: new Date().toISOString(),
          items: body.items.map((item) => ({
            ...item,
            id: 31,
            modelName: equipment.name,
            assignedUnits: [],
          })),
          extensions: [],
          returnIssues: [],
        })
        return reply(requests[0], 201)
      case '/requests/12/approve':
        review.status = 'APPROVED'
        return reply(review)
      case '/requests/10/pickup':
        approved.status = 'ISSUED'
        return reply(approved)
      case '/requests/10/extensions':
        approved.extensions.push({
          ...body,
          status: 'PENDING',
          createdAt: new Date().toISOString(),
        })
        return reply(approved)
      case '/requests/10/return':
        approved.status = body.hasIssues ? 'DISPUTE' : 'RETURNED'
        approved.returnIssues = body.issues.map((issue, index) => ({
          ...issue,
          id: index + 1,
          isResolved: false,
        }))
        approved.isReturnVerified = false
        return reply(approved)
      case '/requests/11/cancel':
        requests[0].status = 'CANCELLED'
        return reply(requests[0])
      default:
        return reply({}, 404)
    }
  }
  return {
    handle,
    calls,
    get refreshCount() {
      return refreshCount
    },
  }
}
