;(() => {
  'use strict'
  const { topics, cases, refs, find, topicState, fresh, restore, assess, verdict, report } =
    ReleaseReview
  const $ = (id) => document.getElementById(id)
  const key = 'zj57.review.v1'
  let state = fresh(),
    dirty = false,
    timer
  const say = (text) => {
    $('notice').textContent = text
    clearTimeout(timer)
    timer = setTimeout(() => {
      $('notice').textContent = ''
    }, 4000)
  }
  const node = (tag, text, cls = '') => {
    const element = document.createElement(tag)
    element.className = cls
    element.textContent = text
    return element
  }
  const button = (label, active, click) => {
    const b = node('button', label)
    b.type = 'button'
    b.setAttribute('aria-pressed', String(active))
    b.onclick = click
    return b
  }
  function edit(upstream = false) {
    dirty = true
    $('saved').textContent = '未保存'
    if (upstream && state.decision) {
      $('decision').value = state.decision = ''
      say('评审依据已改变，请复核原来的结论并重新选择建议。')
    }
  }
  function sync() {
    const { result: r, issues, todo, status } = assess(state)
    $('ready').textContent = status
    $('todo').textContent = todo.length ? '待完成 · ' + todo.join('、') : '材料完整，请人工复核。'
    const concern = issues.length ? '退步项 · ' + issues.join('、') : ''
    $('checklist').textContent = todo.length
      ? $('todo').textContent
      : status + '。' + (concern || '请提交人工复核。')
    $('brief').textContent =
      '优先主题 · ' +
      topics[state.topic].label +
      '　/　' +
      (state.ref === null
        ? '待选依据'
        : state.ref === -1
          ? '证据不足'
          : '已引「' + refs[state.ref].split('｜')[0] + '」') +
      '　/　' +
      (concern || (r ? '未发现规则退步' : '待重新核验'))
  }

  function drawTopics() {
    $('topics').replaceChildren(
      ...topics.map(({ label, quotes, focus }, i) => {
        const b = button(label, state.topic === i, () => {
          if (i === state.topic) return
          if (
            state.why.trim() &&
            state.why !== topics[state.topic].why &&
            !confirm('切换主题会替换优先理由和引用，保留两版回答及结论文字。继续吗？')
          )
            return
          Object.assign(state, topicState(i), { active: focus })
          edit(true)
          render()
        })
        b.append(node('small', quotes.length + ' 条'))
        return b
      }),
    )
    $('quotes').replaceChildren(...topics[state.topic].quotes.map((x) => node('li', x)))
    $('relation').textContent =
      '已从「' + topics[state.topic].label + '」带入检索问题。选一段原文作为评审依据。'
  }
  function evidence() {
    const matches = find(state.query)
    const list = $('evidence')
    list.replaceChildren(
      ...matches.map((i) => {
        const [title, body] = refs[i].split('｜')
        const b = button('', i === state.ref, () => {
          if (state.ref === i) return
          state.ref = i
          edit(true)
          evidence()
          sync()
        })
        b.append(
          node('small', i === state.ref ? '✓ 已引用' : '引用此段'),
          node('b', title),
          node('span', body),
        )
        return b
      }),
    )
    if (!matches.length) list.append(node('p', '没有匹配的产品资料。换个关键词，或将证据缺口写入报告。'))
    $('gap').setAttribute('aria-pressed', String(state.ref === -1))
    $('gap').textContent = state.ref === -1 ? '✓ 已记录证据不足' : '记录为证据不足'
  }
  $('query').oninput = () => {
    state.query = $('query').value
    state.ref = null
    $('evidence').replaceChildren(node('p', '问题已更新，请重新查找原文。'))
    $('gap').textContent = '记录为证据不足'
    $('gap').setAttribute('aria-pressed', 'false')
    edit(true)
    sync()
  }
  $('lookup').onsubmit = (e) => {
    e.preventDefault()
    if (!state.query.trim()) return say('请输入要查的问题。')
    evidence()
    sync()
  }
  $('gap').onclick = () => {
    if (!state.query.trim()) return say('请写下缺少依据的问题。')
    state.ref = state.ref === -1 ? null : -1
    edit(true)
    evidence()
    sync()
  }

  function showCase() {
    const i = state.active
    $('ask').textContent = cases[i].ask
    $('ref').textContent = '帮助原文　' + refs[cases[i].ref].split('｜')[1]
    $('rules').textContent = '必含　' + cases[i].yes + '　/　禁用　' + cases[i].no
    for (const field of ['a', 'b']) $(field).value = state.answers[i][field]
  }
  function grade() {
    const { result: r, issues } = assess(state)
    $('lead').textContent = !r
      ? '回答已修改。请重新核验，再决定下一步。'
      : issues.length
        ? '新版有 ' + r.improvements + ' 项改善，但「' + issues.join('、') + '」出现退步。该发布吗？'
        : '四道题已核验。结合用户反馈和回答依据，给出发布建议。'
    const metrics = $('metrics')
    metrics.replaceChildren(node('span', '回答规则通过率　/　4 题'))
    for (const [label, value] of [
      ['A', r?.rateA],
      ['B', r?.rateB],
    ]) {
      const row = node('div', '', 'barline')
      const bar = node('span', '', 'track')
      const fill = node('i', '')
      fill.style.width = (value || 0) + '%'
      bar.append(fill)
      row.append(node('span', label), bar, node('b', r ? value + '%' : '—'))
      metrics.append(row)
    }
    $('recap').textContent = r
      ? '4 道固定题中，A 通过 ' +
        r.a +
        ' 题，B 通过 ' +
        r.b +
        ' 题。' +
        r.improvements +
        ' 项改善，' +
        r.regressions +
        ' 项退步。'
      : '有回答待重新核验，旧分数已隐藏。'
    $('cases').replaceChildren(
      ...cases.map(({ label }, i) => {
        const row = r?.rows[i]
        const b = button(label, i === state.active, () => {
          state.active = i
          showCase()
          grade()
        })
        b.append(node('small', verdict(row), row?.regression ? 'warn' : ''))
        return b
      }),
    )
    const selected = r?.rows[state.active]
    for (const k of ['a', 'b']) {
      const item = selected?.[k]
      const out = $('grade' + k.toUpperCase())
      out.textContent = !item ? '待核验' : item.pass ? '✓ 规则通过' : item.reason
      out.className = item?.pass ? 'pass' : 'warn'
    }
    sync()
  }
  for (const k of ['a', 'b'])
    $(k).oninput = () => {
      state.answers[state.active][k] = $(k).value
      edit(true)
      if (!state.pending) {
        state.pending = true
        grade()
      }
    }
  $('verify').onclick = () => {
    const empty = state.answers.findIndex(({ a, b }) => !a.trim() || !b.trim())
    if (empty !== -1) {
      state.active = empty
      showCase()
      grade()
      $(state.answers[empty].a.trim() ? 'b' : 'a').focus()
      return say('请补齐两版回答。')
    }
    state.pending = false
    grade()
    say('已重新核验。' + $('recap').textContent)
  }
  const fields = ['why', 'owner', 'decision', 'risk', 'reason']
  for (const field of fields)
    $(field).oninput = () => {
      state[field] = $(field).value
      edit(field === 'why')
      sync()
    }
  function render() {
    for (const field of [...fields, 'query']) $(field).value = state[field]
    drawTopics()
    if (state.ref === null) $('evidence').replaceChildren(node('p', '请查找并选择原文。'))
    else evidence()
    showCase()
    grade()
  }

  $('save').onclick = () => {
    try {
      localStorage.setItem(key, JSON.stringify(state))
      dirty = false
      $('saved').textContent = '已保存至本机'
      say('已保存这份草稿。下次用相同浏览器打开会自动恢复。')
    } catch {
      say('本地存储不可用，请导出报告保留内容。')
    }
  }
  $('clear').onclick = () => {
    if (!confirm('清除本页的本地草稿与未保存修改，恢复示例？')) return
    try {
      localStorage.removeItem(key)
    } catch {
      return say('存储不可用，无法确认本机草稿已清除。')
    }
    dirty = false
    state = fresh()
    $('saved').textContent = '示例数据'
    render()
    say('已清除本页草稿。')
  }
  $('export').onclick = $('download').onclick = () => {
    const blob = new Blob([report(state)], { type: 'text/markdown;charset=utf-8' })
    const link = node('a', '')
    link.href = URL.createObjectURL(blob)
    link.download = '小记-上线评审-' + (assess(state).todo.length ? '草稿' : '待复核') + '.md'
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  window.addEventListener('beforeunload', (event) => {
    if (dirty) {
      event.preventDefault()
      event.returnValue = true
    }
  })
  const sections = [...document.querySelectorAll('article section')]
  const anchors = [...document.querySelectorAll('nav a')]
  function locate() {
    let index = 0
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top < window.innerHeight * 0.38) index = i
    })
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 5)
      index = sections.length - 1
    anchors.forEach((a, i) =>
      i === index ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'),
    )
  }
  window.addEventListener('scroll', locate, { passive: true })
  $('saved').textContent = '示例数据'
  try {
    const draft = localStorage.getItem(key)
    if (draft) {
      state = restore(draft)
      $('saved').textContent = '已恢复草稿'
    }
  } catch {
    $('saved').textContent = '草稿不可用'
    say('未能恢复草稿，已打开示例。')
  }
  render()
  locate()
})()
