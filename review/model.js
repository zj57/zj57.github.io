;(() => {
  'use strict'
  const { FeedbackLab: feedback, LookupLab: knowledge, CompareLab: compare } = globalThis
  const topics = feedback
    .cluster(feedback.examples)
    .map((group) => {
      const spec = group.label.includes('转写')
        ? [
            '转写识别',
            '修改发言人姓名',
            2,
            '多名发言人被合并时，用户要逐段修正姓名。先核对助手给出的批量修改办法。',
          ]
        : group.label.includes('待办')
          ? [
              '待办分配',
              '待办提醒',
              3,
              '改派任务后，原负责人仍可能收到提醒。先确认助手是否说清提醒的触发条件。',
            ]
          : [
              '纪要导出',
              '纪要支持导出成哪些格式？',
              1,
              '用户在导出时遇到空白文件和排版问题。先让助手说清可选格式，导出故障仍需单独排查。',
            ]
      const [label, query, focus, why] = spec
      return { label, query, focus, why, quotes: group.indices.map((i) => feedback.examples[i]) }
    })
    .sort((a, b) => a.focus - b.focus)

  // Two existing cases plus two topic-specific checks. Each has a stable help-document reference.
  const cases = [
    { ...compare.examples[0], ref: 4, label: '分享有效期' },
    { ...compare.examples[1], ref: 3, label: '导出格式' },
    {
      ask: '怎样一次修改同一发言人的所有段落？',
      yes: '发言人，替换全部',
      no: '逐段修改',
      a: '只能逐段修改姓名。',
      b: '点开发言人标签，输入姓名，选择「替换全部」。',
      ref: 2,
      label: '发言人校对',
    },
    {
      ask: '指定负责人后，什么时候会收到待办提醒？',
      yes: '截止日，上午 9 点',
      no: '每天',
      a: '设置日期后，截止日当天上午 9 点会收到提醒。',
      b: '需指定负责人和日期，小记在截止日当天上午 9 点发送提醒。',
      ref: 6,
      label: '提醒条件',
    },
  ]
  const choices = ['', '暂缓上线', '小范围试用', '提交上线审批']
  const refs = knowledge.examples
  const find = (q) => knowledge.search(refs, q).map((hit) => hit.index)
  const topicState = (i) => ({
    topic: i,
    query: topics[i].query,
    why: topics[i].why,
    ref: find(topics[i].query)[0] ?? null,
  })
  const fresh = () => ({
    ...topicState(0),
    active: 0,
    answers: cases.map(({ a, b }) => ({ a, b })),
    pending: false,
    owner: '',
    risk: '',
    reason: '',
    decision: '',
  })
  function restore(text) {
    const s = JSON.parse(text)
    const validIndex = (n, arr) => Number.isInteger(n) && n >= 0 && n < arr.length
    const valid = (s, n) => typeof s === 'string' && s.length <= n
    if (
      !s ||
      !validIndex(s.topic, topics) ||
      !validIndex(s.active, cases) ||
      !valid(s.query, 140) ||
      !valid(s.why, 600) ||
      !valid(s.owner, 60) ||
      !valid(s.risk, 1200) ||
      !valid(s.reason, 1200) ||
      !choices.includes(s.decision) ||
      typeof s.pending !== 'boolean' ||
      !Array.isArray(s.answers) ||
      s.answers.length !== cases.length ||
      !s.answers.every((row) => row && valid(row.a, 1200) && valid(row.b, 1200)) ||
      !(s.ref === null || s.ref === -1 || find(s.query).includes(s.ref))
    )
      throw Error('草稿格式与当前评审不一致')
    if (s.answers.some((x) => !x.a.trim() || !x.b.trim())) s.pending = true
    return s
  }
  function assess(s) {
    const items = cases.map((c, i) => ({ ...c, a: s.answers[i].a, b: s.answers[i].b }))
    const result = s.pending ? null : compare.summarize(items)
    const todo = []
    if (!s.why.trim()) todo.push('优先理由')
    if (!s.query.trim() || s.ref === null || (s.ref !== -1 && !find(s.query).includes(s.ref)))
      todo.push('产品依据')
    if (!result) todo.push('重新核验')
    if (!s.owner.trim()) todo.push('负责人')
    if (!s.decision) todo.push('评审建议')
    if (!s.risk.trim()) todo.push('风险')
    if (!s.reason.trim()) todo.push('结论')
    const status = todo.length ? '评审草稿' : '材料已就绪'
    const issues = result ? result.rows.flatMap((r, i) => (r.regression ? [cases[i].label] : [])) : []
    return { items, result, todo, status, issues }
  }
  const verdict = (row) =>
    !row
      ? '待核验'
      : row.regression
        ? '退步'
        : row.improved
          ? '改善'
          : row.a.pass
            ? '均通过'
            : '均未通过'
  function report(s) {
    const { items, result, todo, status, issues } = assess(s)
    const topic = topics[s.topic]
    const md = ['# 小记 · 会议助手上线评审', '', status + '　·　虚构产品练习，未执行发布。']
    // Place every user-entered line in an indented Markdown code block.
    const field = (name, value) =>
      md.push(
        '',
        '**' + name + '**',
        '',
        ...(value.trim() || '待补充').split(/\r\n?|\n/).map((x) => '    ' + x),
      )
    if (todo.length) md.push('', '待完成　' + todo.join('、'))
    field('评审建议', s.decision)
    field('负责人', s.owner)
    field('结论与下一步', s.reason)
    field('风险与应对', s.risk)
    md.push(
      '',
      '## 01　优先主题 · ' + topic.label,
      '',
      topic.quotes.length + ' 条相关反馈，共 ' + feedback.examples.length + ' 条。',
    )
    field('优先理由', s.why)
    md.push('', ...topic.quotes.map((x) => '- ' + x))
    md.push('', '## 02　产品依据')
    field('检索问题', s.query)
    field(
      '引用原文',
      s.ref === -1 ? '已记录证据不足，需要补充资料。' : s.ref === null ? '待检索或选取' : refs[s.ref],
    )
    md.push(
      '',
      '## 03　回答对照',
      '',
      result
        ? 'A 通过 ' +
            result.rateA +
            '%，B 通过 ' +
            result.rateB +
            '%。共 ' +
            items.length +
            ' 题，' +
            result.improvements +
            ' 项改善，' +
            result.regressions +
            ' 项退步。'
        : '回答已改动。核验前不沿用旧结果。',
    )
    if (issues.length) md.push('', '退步项　' + issues.join('、'))
    items.forEach((item, i) => {
      const row = result?.rows[i]
      md.push(
        '',
        '### ' + (i + 1) + '. ' + item.ask + '　·　' + verdict(row),
        '',
        '依据　' + refs[item.ref],
        '',
        '必含　' + item.yes + '　/　禁用　' + item.no,
      )
      for (const key of ['a', 'b'])
        field(
          key.toUpperCase() + '　' + (!row ? '待核验' : row[key].pass ? '通过' : row[key].reason),
          item[key],
        )
    })
    md.push('', '检索基于关键词，规则只检查词语是否出现。上线仍需结合原文、人工复核和真实数据。', '')
    return md.join('\n')
  }
  globalThis.ReleaseReview = {
    topics,
    cases,
    refs,
    find,
    topicState,
    fresh,
    restore,
    assess,
    verdict,
    report,
  }
})()
