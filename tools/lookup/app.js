'use strict'
;(() => {
  const { examples, questions, search } = globalThis.LookupLab
  const sample = examples.join('\n')
  const raw = el('raw'),
    query = el('query'),
    results = el('results'),
    bench = el('benchmark')
  let current = '',
    scores = ''
  results.setAttribute('aria-live', 'polite')
  bench.setAttribute('aria-live', 'polite')

  function buttons() {
    el('copy').disabled = el('export').disabled = !(current || scores)
  }

  function reset(message) {
    current = ''
    results.replaceChildren(block('p', 'tip', message))
    buttons()
  }

  function editSource() {
    const count = raw.value.split('\n').filter((s) => s.trim()).length
    const valid = count > 0 && count <= 500 && raw.value.length <= raw.maxLength
    el('linecount').textContent =
      count + ' / 500 段' + (valid ? '' : count ? ' · 请分批输入' : ' · 请先添加资料')
    el('linecount').className = valid ? 'tip' : 'bad'
    el('run').disabled = !valid
    const changed = raw.value !== sample
    el('bench').disabled = changed
    el('bench').textContent = changed ? '恢复示例后可测 7 道题' : '跑一遍 7 道示例题'
    scores = ''
    bench.replaceChildren()
    reset('资料已更新，请重新检索。')
  }

  // Merge overlapping Chinese pairs. Use text nodes for all user content.
  function highlight(node, text, terms) {
    const mask = new Uint8Array(text.length)
    for (const term of terms) {
      if (!term) continue
      let at = text.indexOf(term)
      while (at >= 0) {
        mask.fill(1, at, at + term.length)
        at = text.indexOf(term, at + 1)
      }
    }
    let start = 0
    for (let i = 1; i <= text.length; i++) {
      if (mask[i] === mask[start]) continue
      const part = text.slice(start, i)
      node.append(mask[start] ? make('mark', part) : document.createTextNode(part))
      start = i
    }
  }

  function run() {
    if (el('run').disabled) return notify('请检查知识库中的资料段数。')
    const q = query.value.trim()
    if (!q) return reset('请输入想查询的问题。')
    const lines = raw.value.split('\n')
    const hits = search(lines, q)
    const md = ['# 资料检索报告', '', '## 问题', '', '    ' + q, '']
    results.replaceChildren()
    if (!hits.length) {
      const message = '没有匹配的资料。请换个关键词，或补充依据后再回答。'
      results.append(block('p', 'hit', message))
      md.push(message)
    }
    hits.forEach(({ index, score, terms }, i) => {
      const source = lines[index]
      const sep = source.indexOf('｜')
      const caption = '第 ' + (index + 1) + ' 行 · 相关度 ' + score.toFixed(1)
      const title = make('h3', '')
      highlight(title, sep > 0 ? source.slice(0, sep) : '原文摘录', terms)
      const body = make('p', '')
      highlight(body, source.slice(sep + 1), terms)
      const item = block('article', 'hit')
      item.append(make('small', caption), title, body)
      results.append(item)
      md.push('## ' + (i + 1) + '. ' + caption, '', '    ' + source, '')
    })
    current = md.join('\n') + '\n\n相关度只用于本次排序，引用前请核对原文。'
    buttons()
  }

  function ask(i) {
    query.value = questions[i].q
    run()
  }

  function evaluate() {
    if (raw.value !== sample) return
    const rows = questions.map(({ q, expected }) => {
      const hits = search(examples, q)
      const rank = hits.findIndex((hit) => hit.index === expected)
      const ok = expected === null ? !hits.length : rank >= 0
      const result =
        expected === null
          ? ok
            ? '已拦截'
            : '误匹配'
          : '预期第 ' + (expected + 1) + ' 行 · ' + (ok ? '排名第 ' + (rank + 1) : '未进前三')
      return { q, expected, ok, result }
    })
    const ratio = (subset) => subset.filter((r) => r.ok).length + '/' + subset.length
    const summary =
      'Top 3 命中 ' +
      ratio(rows.filter((r) => r.expected !== null)) +
      ' · 无依据拦截 ' +
      ratio(rows.filter((r) => r.expected === null))
    bench.replaceChildren(make('h3', summary), block('p', 'tip', '点击题目查看对应原文。'))
    const md = ['## 七题示例评测', '', summary, '']
    rows.forEach(({ q, ok, result }, i) => {
      const row = block('div', 'hit')
      row.append(
        action(q, () => {
          ask(i)
          results.scrollIntoView({ block: 'nearest' })
        }),
        block('p', ok ? 'good' : 'bad', result),
      )
      bench.append(row)
      md.push(i + 1 + '. ' + q + '　' + result)
    })
    scores = md.join('\n')
    buttons()
    bench.scrollIntoView({ block: 'nearest' })
  }

  function loadSample() {
    raw.value = sample
    editSource()
    ask(0)
  }
  for (const [i, label] of [
    [0, '录音时长'],
    [3, '导出格式'],
    [5, 'PDF 加密？'],
  ]) {
    const chip = action(label, () => ask(i), 'chip')
    chip.title = questions[i].q
    el('prompts').append(chip)
  }
  el('question').onsubmit = (event) => {
    event.preventDefault()
    run()
  }
  query.oninput = () => reset('问题已更改，请重新检索。')
  raw.oninput = editSource
  el('bench').onclick = evaluate
  el('sample').onclick = () => {
    if (!raw.value.trim() || raw.value === sample || confirmReplace()) loadSample()
  }
  importLines(500, editSource)
  report('资料检索报告', () => [current, scores].filter(Boolean).join('\n\n'))
  loadSample()
})()
