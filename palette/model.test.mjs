import assert from 'node:assert/strict'
import test from 'node:test'
import { minimumBrightness } from './bounds.js'
import { css, initial, generate, repair, threshold } from './model.js'
import { contrast, valid, decode, encode, labelColor } from '../assets/chroma.js'

test('HSV bounds interpolate adjacent points and wrap the hue', () => {
  assert.equal(minimumBrightness(0, 25), 96)
  assert.equal(minimumBrightness(360, 25), 96)
  assert.equal(minimumBrightness(-10, 25), 96)
  assert.equal(minimumBrightness(120, 100), 40)
})

test('WCAG sRGB reference values and threshold', () => {
  assert.equal(contrast('#000000', '#FFFFFF'), 21)
  assert.equal(contrast('#234567', '#234567'), 1)
  assert.equal(labelColor('#FAFAFA'), '#000000')
  assert.ok(contrast('#767676', '#FFFFFF') >= threshold)
  assert.ok(contrast('#777777', '#FFFFFF') < threshold)
})

test('every style generates readable foregrounds across different inputs', () => {
  let seed = 9
  const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647)
  for (const mode of ['mix', 'warm', 'cool', 'near', 'dark']) {
    for (let trial = 0; trial < 200; trial++) {
      const c = generate(mode, initial, [], random)
      assert.equal(c.length, 5)
      assert.ok(c.every(valid))
      assert.ok(contrast(c[0], c[4]) >= threshold)
      assert.ok(contrast(c[1], c[4]) >= threshold)
    }
  }
})

test('locked values survive shuffling and repair, including low-contrast cases', () => {
  const locked = [true, false, true, false, true]
  const c = ['#888888', '#999999', '#FFFF00', '#FF6600', '#888888']
  const fixed = repair(c, locked)
  const changed = generate('cool', c, locked)
  for (const next of [fixed, changed]) {
    for (const i of [0, 2, 4]) assert.equal(next[i], c[i])
    assert.ok(contrast(next[1], c[4]) >= threshold)
  }
  assert.notEqual(changed, c)
  assert.equal(fixed[3], c[3])
})

test('shared URL fragment carries exactly five colors and rejects other text', () => {
  assert.deepEqual(decode(encode(initial)), initial)
  assert.equal(decode(encode(initial) + '?url=file'), null)
  assert.equal(decode('#000000'), null)
  assert.equal(decode('#000000-111111-222222-333333-ZZZZZZ'), null)
  assert.throws(() => encode(['#000000']))
})

test('CSS export contains only the five selected properties', () => {
  const output = css(initial)
  assert.equal(output.match(/--\w+:/g).length, 5)
  for (const color of initial) assert.ok(output.includes(color))
  assert.throws(() => css(initial.with(0, 'red; } body {')))
})
