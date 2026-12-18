import test from 'node:test'
import assert from 'node:assert/strict'
import { seeded, customerRows, customers, advance, queue, record } from '../dist/data.js'
import { containsPoint, nextIndex, readerMarkup } from '../dist/deck.js'
import { qrMatrix } from '../dist/cartridges.js'

test('Both QC queues group synthetic work by customer, then order', () => {
  for (const module of [0, 1]) {
    const rows = queue(seeded(), module, 4)
    for (const [i, expected] of [
      [0, [140, 141, 142]],
      [1, [143, 144]],
    ]) {
      const matching = customerRows(rows, { customer: customers[i] })
      assert.deepEqual(
        matching.map((r) => r.id),
        expected,
      )
    }
    assert.deepEqual(
      customerRows(rows, rows[0])
        .filter((r) => r.order === 'ORD-480')
        .map((r) => r.id),
      [140, 142],
    )
  }
})
test('The chosen customer stays with a returned record through its next review', () => {
  const state = seeded(),
    r = queue(state, 0, 4).find((row) => row.id === 143)
  advance(state, r, 2, 'Incorrect sequence')
  advance(state, r)
  advance(state, r)
  assert.equal(r.stage, 4)
  assert.equal(r.customer, 'Finch & Quill Law')
  assert.equal(r.order, 'ORD-483')
})
test('Both arrows wrap safely, including a single linked item', () => {
  assert.equal(nextIndex(0, 4, -1), 3)
  assert.equal(nextIndex(3, 4, 1), 0)
  assert.equal(nextIndex(0, 1, -1), 0)
})
test('A pointer release must fall within the reader', () => {
  const r = { left: 23, top: 140, right: 419, bottom: 203 }
  assert(containsPoint(r, 23, 203))
  assert(!containsPoint(r, 419.1, 203))
  assert(!containsPoint(r, 181, 139))
})
test('Tags are record-specific, deterministic and match the keyboard alternative', () => {
  const a = record(0, 3, 120).qr,
    b = record(0, 4, 140).qr,
    c = record(1, 4, 140).qr
  assert.equal(a, 'DEMO_B120_F01_DOC')
  assert.equal(b, 'DEMO_B140_F01_DOC')
  assert.equal(c, 'DEMO_B140_F01_FILM')
  const mat = qrMatrix(a)
  assert.equal(mat.length, 25)
  assert.ok(mat.every((row) => row.length === 25 && row.every((cell) => typeof cell === 'boolean')))
  assert.deepEqual(qrMatrix(a), mat)
  assert.notDeepEqual(qrMatrix(b), mat)
  assert.notDeepEqual(qrMatrix(b), qrMatrix(c))
  assert.ok(readerMarkup(a).includes('data-code="' + a + '"'))
  assert.match(readerMarkup(a), /id="qr" type="text"/)
})
