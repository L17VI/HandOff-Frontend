import assert from 'node:assert/strict'
import { test, after } from 'node:test'
import { createServer } from 'vite'
const server = await createServer({
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
})
after(() => server.close())
const { decide } = await server.ssrLoadModule('/src/features/requests/api/staff.ts')
const { getPendingConflicts, getOverviewEntries } = await server.ssrLoadModule(
  '/src/features/lab-overview/overview.ts',
)
const { readRequest } = await server.ssrLoadModule('/src/features/requests/api/requests.ts')
test('пересечения учитывают даты, модель и статус заявки', () => {
  const request = {
    id: '1',
    equipmentIds: ['7'],
    status: 'pending',
    range: { start: '2027-01-01', end: '2027-01-03' },
  }
  const other = { ...request, id: '2', range: { start: '2027-01-03', end: '2027-01-04' } }
  const rows = [
    request,
    other,
    { ...other, id: '3', status: 'overdue' },
    { ...other, id: '4', equipmentIds: ['8'] },
    { ...other, id: '5', range: { ...other.range, start: '2027-01-04' } },
  ]
  assert.deepEqual(getPendingConflicts(request, rows), [other])
  assert.deepEqual(getOverviewEntries('issued', rows), [rows[2]])
})
test('нельзя отказать без причины или повторно одобрить продление', async () => {
  await assert.rejects(decide({ id: '2' }, 'denyExtension', new FormData()), /пояснение/)
  await assert.rejects(decide({ id: '2' }, 'extend', new FormData()), /рассмотрен/)
})
test('история решений по продлению строится из ответа сервера', () => {
  const entry = {
    createdAt: '2027-01-01',
    reviewedAt: '2027-01-02',
    reason: 'Монтаж',
    newEndDate: '2027-01-09',
  }
  const request = readRequest({
    id: 1,
    status: 'ISSUED',
    startDate: '2027-01-01',
    endDate: '2027-01-05',
    purpose: 'Монтаж',
    usageLocation: 'Лаборатория',
    createdAt: '2026-12-01',
    items: [],
    returnIssues: [],
    extensions: [{ ...entry, status: 'REJECTED', rejectionReason: 'Занято' }],
  })
  assert.equal(request.history[0].kind, 'extension_rejected')
  assert.equal(request.history[0].note, 'Занято')
  assert.equal(request.range.end, '2027-01-05')
})
