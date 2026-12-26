import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createContext, runInContext } from 'node:vm'

// Load the two browser scripts in page order, with no DOM, network or module loader.
const page = createContext({})
for (const file of ['minisearch.min.js', 'engine.js']) {
  const source = readFileSync(new URL(file, import.meta.url), 'utf8')
  runInContext(source, page, { filename: file })
}
const { examples, questions, search } = page.LookupLab

test('all five answerable questions retrieve the original row in their first three hits', () => {
  const cases = questions.filter(({ expected }) => expected !== null)
  assert.equal(cases.length, 5)
  for (const { q, expected } of cases) {
    const hits = search(examples, q)
    assert.ok(
      hits.some(({ index }) => index === expected),
      q,
    )
    assert.ok(hits.length <= 3)
    for (const { index, score, terms } of hits) {
      assert.ok(Number.isFinite(score) && score > 0)
      assert.ok(terms.length && terms.every((term) => term && examples[index].includes(term)))
    }
  }
})

test('both unsupported questions abstain even with partial vocabulary overlap', () => {
  const cases = questions.filter(({ expected }) => expected === null)
  assert.equal(cases.length, 2)
  for (const { q } of cases) assert.equal(search(examples, q).length, 0, q)
  for (const q of ['', '  ', '？', '请问小记怎么用？', 'PDF 支持加密吗？'])
    assert.equal(search(examples, q).length, 0, q)
})

test('search handles numbers, mixed-case Latin token matches and blank source rows', () => {
  const lines = ['', '附件｜支持 MP3，最长 90 分钟。', '', '附件｜支持 M4A，最长 60 分钟。']
  const [hit] = search(lines, 'mp3 90')
  assert.equal(hit.index, 1)
  assert.ok(hit.terms.includes('MP3') && hit.terms.includes('90'))
  assert.equal(search(lines, 'mp3 60').length, 0)
  assert.equal(search([], '附件').length, 0)
})

test('a large local collection returns three ranked matches and reflects in-place edits', () => {
  const lines = Array.from({ length: 500 }, (_, i) => '文档 ' + i + '｜查看附件。')
  lines[413] = '导出文档｜可选择 CSV 文件。'
  const hits = search(lines, '文档')
  assert.equal(hits.length, 3)
  assert.ok(hits[0].score >= hits[1].score && hits[1].score >= hits[2].score)
  assert.equal(search(lines, 'CSV')[0].index, 413)
  lines[413] = '导出文档｜可选择 HTML 文件。'
  assert.equal(search(lines, 'CSV').length, 0)
  assert.equal(search(lines, 'html')[0].index, 413)
})
