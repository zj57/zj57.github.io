;(() => {
  'use strict'
  const { examples, evaluate, summarize } = globalThis.CompareLab
  const fields = ['ask', 'yes', 'no', 'a', 'b']
  const fresh = () => examples.map((item) => ({ ...item }))
  let items = fresh()
  let active = 0
  let regressionsOnly = false
  const dirty = () => fields.some((key) => el(key).value !== (items[active]?.[key] ?? ''))
  const signed = (n) => (n > 0 ? '+' : '') + n
  const describe = (row) =>
    row.regression ? '退步' : row.improved ? '改善' : row.a.pass ? '均通过' : '均未通过'
  const verdict = (score) => (score.pass ? '通过' : '未通过，' + score.reason)

  function load(index) {
    active = index
    const options = items.map((item, i) => seq(i) + ' · ' + item.ask)
    if (!items[index]) options.push('新用例 · 待填写')
    el('choose').replaceChildren(...options.map((text, i) => new Option(text, String(i))))
    el('choose').value = String(index)
    for (const key of fields) el(key).value = items[index]?.[key] ?? ''
    el('remove').textContent = items[index] ? '删除本条' : '取消新增'
    el('remove').disabled = !items.length
  }

  function select(index) {
    if (index !== active && dirty() && !confirm('有未应用的修改，放弃这些修改并切换用例？')) {
      el('choose').value = String(active)
      return
    }
    if (index !== active) load(index)
    el('ask').focus()
  }

  function draw() {
    const r = summarize(items)
    const metrics = block('div', 'metrics')
    for (const [name, value] of [
      ['A 通过率', items.length ? r.rateA + '%' : '—'],
      ['B 通过率', items.length ? r.rateB + '%' : '—'],
      ['变化 · 百分点', items.length ? signed(r.change) : '—'],
    ]) {
      const tile = block('div', 'metric')
      tile.append(make('small', name), make('strong', value))
      metrics.append(tile)
    }
    const summary = block('p', 'tip', '共 ' + items.length + ' 题 · ' + r.improvements + ' 项改善 · ')
    summary.append(block('b', r.regressions ? 'bad' : 'good', r.regressions + ' 项退步'))
    el('results').replaceChildren(metrics, summary)
    const filter = el('regress')
    filter.setAttribute('aria-pressed', String(regressionsOnly))
    filter.textContent = regressionsOnly ? '显示全部' : '只看退步'
    const cases = el('cases')
    cases.replaceChildren()
    r.rows.forEach((row, i) => {
      if (regressionsOnly && !row.regression) return
      const card = block('article', 'case')
      const title = block('div', 'row')
      const edit = action('编辑', () => select(i))
      edit.setAttribute('aria-label', '编辑第 ' + (i + 1) + ' 题')
      title.append(make('b', seq(i) + '　' + items[i].ask), edit)
      const status = block('div', 'row verdict')
      status.append(block('span', 'pill', describe(row)))
      for (const key of ['a', 'b']) {
        status.append(
          block(
            'span',
            row[key].pass ? 'good' : 'bad',
            key.toUpperCase() + (row[key].pass ? ' 通过' : ' 未通过'),
          ),
        )
      }
      card.append(title, status)
      for (const key of ['a', 'b']) {
        if (!row[key].pass) card.append(block('p', 'tip', key.toUpperCase() + ' · ' + row[key].reason))
      }
      cases.append(card)
    })
    if (!cases.childElementCount)
      cases.append(block('p', 'tip', items.length ? '没有退步项。' : '请新增一条用例，或恢复示例。'))
  }

  el('choose').onchange = (e) => select(Number(e.target.value))
  el('add').onclick = () => select(items.length)
  el('run').onclick = () => {
    const draft = Object.fromEntries(fields.map((key) => [key, el(key).value]))
    try {
      evaluate(draft)
    } catch (error) {
      return notify(error.message)
    }
    items[active] = draft
    load(active)
    draw()
    notify('已应用修改，全部用例已重新评测。')
    reveal()
  }
  el('remove').onclick = () => {
    if (!items[active]) return select(0)
    if (!confirm(dirty() ? '删除这条用例并放弃未应用的修改？' : '删除这条用例？')) return
    items.splice(active, 1)
    load(Math.max(0, Math.min(active, items.length - 1)))
    draw()
  }
  el('sample').onclick = () => {
    if (!confirmReplace()) return
    items = fresh()
    regressionsOnly = false
    load(0)
    draw()
  }
  el('regress').onclick = () => {
    regressionsOnly = !regressionsOnly
    draw()
  }
  window.addEventListener('beforeunload', (event) => {
    if (!dirty()) return
    event.preventDefault()
    event.returnValue = true
  })

  report('回答对照评测', () => {
    if (dirty()) return notify('请先应用修改，再复制或导出。')
    if (!items.length) return notify('请先添加用例。')
    const r = summarize(items)
    const lines = [
      '# 回答 A/B 评测',
      '',
      '共 ' +
        items.length +
        ' 题。A 通过 ' +
        r.a +
        ' 题（' +
        r.rateA +
        '%），B 通过 ' +
        r.b +
        ' 题（' +
        r.rateB +
        '%），变化 ' +
        signed(r.change) +
        ' 个百分点。',
      r.improvements + ' 项改善，' + r.regressions + ' 项退步。以下包括全部用例。',
    ]
    items.forEach((item, i) => {
      const row = r.rows[i]
      lines.push('', '## 第 ' + (i + 1) + ' 题 · ' + describe(row), '')
      // 将用户输入统一缩进为 Markdown 纯文本代码块。
      for (const text of [
        '问题　' + item.ask,
        '必含　' + (item.yes || '无'),
        '禁用　' + (item.no || '无'),
        'A　' + item.a,
        verdict(row.a),
        'B　' + item.b,
        verdict(row.b),
      ])
        lines.push(...text.split(/\r\n?|\n/).map((line) => '    ' + line))
    })
    return lines.join('\n')
  })
  load(0)
  draw()
})()
