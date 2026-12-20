import assert from 'node:assert/strict'
import { test } from 'node:test'
import { translate } from '../src/v5/locale.ts'
test('V5 · interfața păstrează cifrele, mărcile și afișarea în română', () => {
  for (const [ro, en] of [
    ['Pauză', 'Pause'],
    ['Încă e deschis?', 'Still open?'],
    ['Vinde 5 produse la Miez', 'Sell 5 items at Miez'],
    ['Încasări 70 lei · costuri curente 5 lei', 'Revenue 70 RON · running costs 5 RON'],
    ['3/5 · Servește clientul', '3/5 · Serve the customer'],
    ['Miez · Zori · Flora', 'Miez · Zori · Flora'],
  ]) {
    assert.equal(translate(ro, 'ro'), ro)
    assert.equal(translate(ro, 'en'), en)
  }
})
