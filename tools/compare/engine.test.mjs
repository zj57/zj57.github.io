import { test } from 'node:test'
import assert from 'node:assert/strict'
import './engine.js'
const { examples, evaluate, summarize } = globalThis.CompareLab

test('四道题有两项改善、一项退步，净提升 25 个百分点', () => {
  const r = summarize(examples)
  assert.deepEqual([r.a, r.b, r.rateA, r.rateB, r.change], [2, 3, 50, 75, 25])
  assert.deepEqual([r.regressions, r.improvements], [1, 2])
  assert.ok(r.rows[0].regression)
  assert.match(r.rows[0].b.reason, /7天.*永久/)
})

test('修复退步项后 B 全过，增删用例会更新分母', () => {
  const items = examples.map((item) => ({ ...item }))
  items[0].b = '7 天后失效。'
  assert.equal(summarize(items).rateB, 100)
  assert.equal(summarize(items).regressions, 0)
  items.push(examples[0])
  assert.equal(summarize(items).rateB, 80)
  assert.equal(summarize(items.slice(-3)).rateB, 66.7)
  assert.equal(summarize([]).rateA, null)
})

test('全角字符、逗号、空格和大小写统一，所有要求都须满足', () => {
  const row = evaluate({
    ask: '格式',
    yes: 'ＰＤＦ，MD, PDF',
    no: 'Word、DOCX',
    a: 'pdf 和 ｍ ｄ',
    b: 'ＰＤＦ\nＷｏｒｄ',
  })
  assert.ok(row.a.pass)
  assert.equal(row.b.pass, false)
  assert.match(row.b.reason, /md.*word/)
  assert.ok(evaluate({ ...examples[0], yes: '' }).regression)
})

test('空白问题、空答案、空条件、互相冲突的条件均无法提交', () => {
  for (const patch of [
    { ask: ' ' },
    { a: '' },
    { b: '\n' },
    { yes: '， ,', no: '' },
    { yes: 'Word文档', no: 'ｗＯｒＤ' },
  ]) {
    assert.throws(() => evaluate({ ...examples[0], ...patch }))
  }
})
