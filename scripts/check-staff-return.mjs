import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  blocksBookingAfterReturn,
  reviewReturn,
} from '../src/features/requests/model/staffReturn.ts'

const submittedAt = '2026-11-30T14:20:00+10:00'
const reviewedAt = '2026-11-30T15:00:00+10:00'
const returnedAt = '2026-11-30T16:00:00+10:00'
const request = {
  status: 'return_pending',
  equipmentIds: ['035', '028'],
  returnReport: { returnedEquipmentIds: ['035'], issue: 'Кабель не вернули.', submittedAt },
  history: [{ kind: 'return_marked', at: submittedAt }],
}
const incomplete = { '035': 'present', '028': 'missing' }
const complete = { '035': 'present', '028': 'present' }
const confirm = { type: 'confirm' }
const dispute = { type: 'dispute', issue: 'incomplete', comment: 'Кабеля нет в коробке.' }

test('нельзя подтвердить неполный или непроверенный комплект', () => {
  assert.ok(reviewReturn(request, incomplete, confirm, reviewedAt).error)
  assert.ok(reviewReturn(request, { '035': 'present' }, confirm, reviewedAt).error)
  assert.ok(reviewReturn(request, complete, dispute, reviewedAt).error)
  assert.ok(reviewReturn(request, incomplete, { ...dispute, comment: '  ' }, reviewedAt).error)
})

test('спор сохраняет отметку студента и блокирует бронь отсутствующей позиции до сверки', () => {
  const disputed = reviewReturn(request, incomplete, dispute, reviewedAt).request
  assert.equal(disputed.status, 'dispute')
  assert.equal(disputed.returnReport, request.returnReport)
  assert.equal(blocksBookingAfterReturn(disputed, '028'), true)
  assert.equal(blocksBookingAfterReturn(disputed, '035'), false)

  const returned = reviewReturn(disputed, complete, confirm, returnedAt).request
  assert.equal(returned.status, 'returned')
  assert.equal(blocksBookingAfterReturn(returned, '028'), false)
  assert.deepEqual(
    returned.history.map(({ kind }) => kind),
    ['returned', 'return_disputed', 'return_marked'],
  )
  assert.ok(reviewReturn(returned, complete, confirm, returnedAt).error)
})
