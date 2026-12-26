import assert from 'node:assert/strict'
import { test } from 'node:test'
import '../tools/cluster/feedback.js'
import '../tools/lookup/engine.js'
import '../tools/compare/engine.js'
import './model.js'

const { topics, cases, refs, topicState, fresh, assess, restore, report, find } =
  globalThis.ReleaseReview

test('the priority, reference and focused test case refer to the same feature', () => {
  assert.equal(topics.length, 3)
  assert.equal(new Set(topics.flatMap((t) => t.quotes)).size, 12)
  topics.forEach((topic, i) => {
    const s = { ...fresh(), ...topicState(i) }
    assert.equal(s.ref, cases[topic.focus].ref)
    assert.match(report(s), new RegExp(topic.label))
    assert.ok(report(s).includes(refs[s.ref]))
  })
})

test('the overall improvement still contains a regression until explicitly rechecked', () => {
  const s = fresh()
  const { result: r, issues } = assess(s)
  assert.deepEqual([r.rateA, r.rateB, r.regressions, r.improvements], [50, 75, 1, 2])
  assert.deepEqual(issues, ['分享有效期'])
  s.answers[0].b = '链接创建 7 天后失效。'
  s.pending = true
  assert.equal(assess(s).result, null)
  assert.doesNotMatch(report(s), /75%/)
  assert.match(report(s), /待核验/)
  s.pending = false
  assert.equal(assess(s).result.rateB, 100)
  assert.equal(assess(s).issues.length, 0)
  assert.equal(assess(s).status, '评审草稿')
})

test('missing evidence, remaining risks and an explicit human recommendation survive reload', () => {
  const s = fresh()
  s.query = '导出的 PDF 可以加密吗？'
  s.ref = null
  assert.deepEqual(find(s.query), [])
  assert.ok(assess(s).todo.includes('产品依据'))
  Object.assign(s, {
    ref: -1,
    decision: '暂缓上线',
    risk: '操作说明缺失',
    owner: '产品经理',
    reason: '先更新文档。\n# 下次再测',
  })
  const draft = restore(JSON.stringify(s))
  assert.deepEqual(draft, s)
  assert.equal(assess(draft).status, '材料已就绪')
  const md = report(draft)
  for (const fragment of ['证据不足', '暂缓上线', '操作说明缺失', '分享有效期', '\n    # 下次再测'])
    assert.ok(md.includes(fragment))
  assert.doesNotMatch(md, /^# 下次再测/m)
})

test('invalid drafts cannot select out-of-range references or forge checks', () => {
  const s = fresh()
  for (const invalid of [
    { topic: 99 },
    { ref: 999 },
    { active: -1 },
    { decision: '已发布' },
    { answers: [] },
  ]) {
    assert.throws(() => restore(JSON.stringify({ ...s, ...invalid })))
  }
  s.answers[1].b = ''
  assert.equal(restore(JSON.stringify(s)).pending, true)
})
