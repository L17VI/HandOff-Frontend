import assert from 'node:assert/strict'
import { test, after } from 'node:test'
import { createServer } from 'vite'
const server = await createServer({
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
})
after(() => server.close())
const { decide } = await server.ssrLoadModule('/src/features/requests/api/staff.ts')
const { readRequest } = await server.ssrLoadModule('/src/features/requests/api/requests.ts')
const request = { id: '1', units: [{ id: '45' }, { id: '46' }] }
test('нельзя подтвердить непроверенный комплект', async () => {
  const form = new FormData()
  form.append('checkedUnit', '45')
  await assert.rejects(decide(request, 'verify', form), /каждый экземпляр/)
})
test('замечания должны относиться к выданной технике', async () => {
  const form = new FormData()
  for (const [key, value] of Object.entries({
    unit: '99',
    description: 'Царапина',
    issueType: 'DAMAGE',
    photos: '',
  })) {
    form.append(key, value)
  }
  await assert.rejects(decide(request, 'report', form), /выберите экземпляр/)
})
test('состояние спора определяется статусом заявки на сервере', () => {
  const issue = { unitId: 45, id: 1, isResolved: true, description: 'Повреждение' }
  const row = {
    id: 1,
    status: 'DISPUTE',
    createdAt: '2027-01-01',
    startDate: '2027-01-02',
    endDate: '2027-01-03',
    items: [],
    purpose: 'Показ',
    usageLocation: 'Зал',
    extensions: [],
    returnIssues: [issue, { ...issue, id: 2, isResolved: false }],
  }
  assert.equal(readRequest(row).status, 'dispute')
  row.returnIssues[1].isResolved = true
  assert.equal(readRequest(row).status, 'dispute')
  assert.equal(
    readRequest({ ...row, status: 'RETURNED', isReturnVerified: true }).status,
    'returned',
  )
})
