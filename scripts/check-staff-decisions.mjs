import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'

const server = await createServer({
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
})
try {
  const { decideStaffRequest } = await server.ssrLoadModule(
    '/src/features/requests/model/staffRequest.ts',
  )
  const { staffOnlyRequests } = await server.ssrLoadModule(
    '/src/features/lab-overview/overviewMocks.ts',
  )
  const { inventoryMocks } = await server.ssrLoadModule(
    '/src/features/equipment/mocks/inventory.ts',
  )
  const current = staffOnlyRequests.find(({ id }) => id === '049')
  assert.ok(current?.extension)
  const at = '2026-11-18T16:40:00+10:00'
  const approve = { type: 'approve_extension' }
  const reject = { type: 'reject_extension', reason: '  На эти даты уже есть бронь.  ' }
  const apply = (requests, decision) =>
    decideStaffRequest(requests, inventoryMocks, current.id, decision, at)
  const anotherBooking = { ...current, id: '096', status: 'approved', extension: undefined }

  test('продление проверяет только дополнительные дни и обновляет срок', () => {
    const originalDay = {
      ...anotherBooking,
      range: { start: current.range.end, end: current.range.end },
    }
    const extraDay = { ...anotherBooking, range: { start: '2026-11-19', end: '2026-11-19' } }
    assert.match(apply([current, extraDay], approve).error, /подтверждённая бронь/)
    const { requests } = apply([current, originalDay], approve)
    assert.equal(requests[0].range.end, current.extension.requestedEnd)
    assert.equal(requests[0].extension, undefined)
    assert.match(apply(requests, approve).error, /уже рассмотрен/)
  })

  test('отказ требует причину, сохраняет её в истории и сохраняет текущий срок', () => {
    assert.match(apply([current], { ...reject, reason: ' ' }).error, /Укажите причину/)
    const { requests } = apply([current], reject)
    assert.equal(requests[0].range.end, current.range.end)
    assert.deepEqual(requests[0].history[0], {
      kind: 'extension_rejected',
      at,
      note: reject.reason.trim(),
    })
  })

  test('отмена сотрудником сохраняет причину и доступна только до выдачи', () => {
    const pending = staffOnlyRequests.find(({ id }) => id === '043')
    assert.ok(pending)
    const reason = 'Оборудование нужно проверить.'
    assert.match(
      decideStaffRequest([pending], inventoryMocks, pending.id, { type: 'cancel', reason: ' ' }, at)
        .error,
      /причину/,
    )
    assert.match(apply([current], { type: 'cancel', reason }).error, /до выдачи/)
    const { requests } = decideStaffRequest(
      [pending],
      inventoryMocks,
      pending.id,
      { type: 'cancel', reason },
      at,
    )
    assert.equal(requests[0].status, 'cancelled')
    assert.deepEqual(requests[0].history[0], { kind: 'staff_cancelled', at, note: reason })
  })
} finally {
  await server.close()
}
