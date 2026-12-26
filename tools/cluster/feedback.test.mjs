import { test } from 'node:test'
import assert from 'node:assert/strict'
import './feedback.js'

const { cluster, examples } = globalThis.FeedbackLab

function assertCoverage(lines, groups) {
  const indices = groups.flatMap((group) => group.indices).sort((a, b) => a - b)
  assert.deepEqual(
    indices,
    Array.from({ length: lines.length }, (_, i) => i),
  )
  for (const group of groups) {
    assert.ok(group.indices.length && group.label && Array.isArray(group.keywords))
  }
}

test('12 条模拟反馈按转写、分配与导出归类，每条可追溯', () => {
  assert.equal(examples.length, 12)
  const groups = cluster(examples, 3)
  assertCoverage(examples, groups)
  assert.equal(groups.length, 3)
  for (const [topic, ids] of [
    ['转写', [0, 3, 6, 10]],
    ['分配', [1, 5, 8, 11]],
    ['导出', [2, 4, 7, 9]],
  ]) {
    const group = groups.find((g) => g.keywords.includes(topic))
    assert.deepEqual(group?.indices, ids)
    assert.ok(group.label.includes(topic))
  }
})

test('2 到 6 组多次执行相同，输入不可变，分组总数恒定', () => {
  const lines = Object.freeze([...examples])
  for (let k = 2; k <= 6; k++) {
    const groups = cluster(lines, k)
    assert.equal(groups.length, k)
    assert.deepEqual(cluster(lines, k), groups)
    assertCoverage(lines, groups)
  }
})

test('短样本、空白和无有效词的行不会丢失，也不会产生空组', () => {
  assert.deepEqual(cluster([]), [])
  assert.deepEqual(cluster(['暂停'], 6), [{ label: '暂停', keywords: ['暂停'], indices: [0] }])
  const lines = [' ', '！？', '👋', '识别', '识别', '导出', null, '']
  const groups = cluster(lines, 6)
  assertCoverage(lines, groups)
  assert.equal(groups.length, 3)
  assert.deepEqual(groups.find((g) => g.label === '待复核').indices, [0, 1, 2, 6, 7])
  assert.deepEqual(groups.find((g) => g.label === '识别').indices, [3, 4])
  assertCoverage(lines, cluster(lines, 2))
  assertCoverage(['', ''], cluster(['', '']))
})

test('英文忽略大小写和全角字符，完全重复的样本不强行拆分', () => {
  const lines = ['PDF download', 'ＰＤＦ DOWNLOAD', 'pdf download', 'VOICE issue', 'voice ISSUE']
  const groups = cluster(lines, 6)
  assertCoverage(lines, groups)
  assert.equal(groups.length, 2)
  assert.deepEqual(groups[0].indices, [0, 1, 2])
  assert.deepEqual(groups[1].indices, [3, 4])
  assert.ok(groups[0].keywords.includes('pdf'))
})
