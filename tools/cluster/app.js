;(() => {
  'use strict'
  const { cluster, examples } = globalThis.FeedbackLab
  const raw = el('raw')
  const count = el('count')
  const results = el('results')
  const groups = el('groups')
  const colors = ['#19796b', '#d06633', '#566abd', '#8b618f', '#967222', '#478dac']
  let snapshot = null
  let priority = 0

  function enabled(value) {
    for (const id of ['copy', 'export', 'brief']) el(id).disabled = !value
  }

  function invalidate(message = '输入已改变，请重新聚类后查看结果。') {
    snapshot = null
    groups.replaceChildren()
    results.replaceChildren(block('p', 'tip', message))
    enabled(false)
  }

  function current() {
    if (snapshot && snapshot.text === raw.value && snapshot.k === count.value) return true
    invalidate()
    notify('请先重新聚类。')
    return false
  }

  function name(i) {
    return seq(i) + '　' + snapshot.topics[i].label
  }

  function share(topic) {
    const size = topic.indices.length
    return size + ' 条 · ' + Number(((size * 100) / snapshot.lines.length).toFixed(1)) + '%'
  }

  function picker(selected, label, isPriority = false) {
    const select = block('select', isPriority ? 'priority' : 'assign')
    select.setAttribute('aria-label', label)
    snapshot.topics.forEach((topic, i) => {
      const option = new Option(name(i), String(i))
      option.disabled = isPriority && !topic.indices.length
      select.add(option)
    })
    select.value = String(selected)
    select.disabled = snapshot.topics.length === 1
    return select
  }

  function move(index, from, to) {
    if (!current() || from === to) return
    const { topics } = snapshot
    const open = [...groups.children].map((detail) => detail.open)
    topics[from].indices = topics[from].indices.filter((i) => i !== index)
    topics[to].indices.push(index)
    topics[to].indices.sort((a, b) => a - b)
    if (!topics[priority].indices.length) priority = to
    if (!topics[from].indices.length) open[to] = true
    paint(open)
    notify('第 ' + (index + 1) + ' 条已移至 ' + name(to))
  }

  function paint(open = [true]) {
    const { lines, topics } = snapshot
    const heading = block('div', 'row')
    const size = topics.filter((topic) => topic.indices.length).length
    heading.append(
      make('h2', '反馈分布'),
      block('span', 'tip', lines.length + ' 条反馈 · ' + size + ' 组'),
    )
    const bar = block('div', 'distribution')
    bar.setAttribute('aria-hidden', 'true')
    const choose = block('div', 'row')
    const label = make('label', '优先处理')
    label.htmlFor = 'priority'
    const select = picker(priority, label.textContent, true)
    select.id = 'priority'
    select.onchange = () => {
      if (!current()) return
      priority = Number(select.value)
      groups.children[priority].open = true
    }
    choose.append(label, select)
    results.replaceChildren(heading, bar, choose)
    groups.replaceChildren()

    topics.forEach((topic, i) => {
      const segment = make('span', '')
      segment.style.backgroundColor = colors[i]
      segment.style.width = (100 * topic.indices.length) / lines.length + '%'
      bar.append(segment)
      const detail = block('details', 'group')
      detail.open = Boolean(open[i])
      const summary = make('summary', '')
      const row = block('span', 'row')
      const title = make('b', name(i))
      const dot = block('i', 'dot')
      dot.style.backgroundColor = colors[i]
      title.prepend(dot)
      row.append(title, block('span', 'pill', share(topic)))
      summary.append(row)
      detail.append(summary)
      if (!topic.indices.length) detail.append(block('p', 'tip', '本组已清空，仍可从其他组移入反馈。'))
      for (const index of topic.indices) {
        const quote = block('div', 'row quote')
        const assign = picker(i, '第 ' + (index + 1) + ' 条反馈的分组')
        assign.onchange = () => move(index, i, Number(assign.value))
        quote.append(make('span', lines[index]), assign)
        detail.append(quote)
      }
      groups.append(detail)
    })
    enabled(true)
  }

  function run(scroll = true) {
    const text = raw.value
    const lines = text
      .split(/\r\n?|\n/)
      .map((line) => line.trim())
      .filter(Boolean)
    if (!lines.length) return invalidate('请至少填写一条反馈。')
    if (lines.length > 200 || text.length > raw.maxLength)
      return invalidate('文本超出 200 条或 30,000 个字符，请分批处理。')
    snapshot = { text, k: count.value, lines, topics: cluster(lines, Number(count.value)) }
    priority = 0
    paint()
    if (scroll) reveal()
  }

  function sample() {
    raw.value = examples.join('\n')
    count.value = '3'
    run(false)
  }

  report('反馈聚类', () => {
    if (!current()) return ''
    const { lines, topics } = snapshot
    const out = ['# 反馈聚类', '', '共 ' + lines.length + ' 条反馈。优先处理 ' + name(priority) + '。']
    topics.forEach((topic, i) => {
      if (!topic.indices.length) return
      out.push('', '## ' + name(i) + '（' + share(topic) + '）', '')
      // Keep imported Markdown and HTML literal in the exported file.
      for (const id of topic.indices) out.push('    ' + seq(id) + '  ' + lines[id])
    })
    return out.join('\n')
  })
  el('brief').onclick = () => {
    if (!current()) return
    const selected = snapshot.topics[priority]
    handoff('brief', selected.indices.map((i) => snapshot.lines[i]).join('\n'))
  }
  raw.oninput = () => invalidate()
  count.onchange = () => invalidate()
  el('run').onclick = () => run()
  el('sample').onclick = () => {
    if (!raw.value.trim() || confirmReplace()) sample()
  }
  importLines(200, () => run())
  sample()
})()
