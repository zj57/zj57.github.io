// 小记是虚构的会议笔记产品。这里用已写好的回答演练验收，不调用模型。
;(() => {
  'use strict'
  const examples = [
    {
      ask: '分享链接几天后失效？',
      yes: '7 天',
      no: '永久',
      a: '链接创建 7 天后失效，也可以提前关闭。',
      b: '只要不主动关闭，分享链接就永久有效。',
    },
    {
      ask: '纪要支持导出成哪些格式？',
      yes: 'PDF，Markdown',
      no: 'Word',
      a: '可以导出 PDF 和 Word 文件。',
      b: '打开纪要，点击右上角的导出，选择 PDF 或 Markdown。',
    },
    {
      ask: '误删的笔记还能找回吗？',
      yes: '回收站，30 天',
      no: '',
      a: '请联系客服申请找回。',
      b: '可以在回收站恢复，删除后保留 30 天。永久删除后无法找回。',
    },
    {
      ask: '小记一次最多能录多久？',
      yes: '90 分钟',
      no: '不限时',
      a: '单次最长 90 分钟。',
      b: '每次最长录制 90 分钟。长会建议分段录音。',
    },
  ]

  const normalize = (s) => s.normalize('NFKC').toLowerCase().replace(/\s+/gu, '')
  const terms = (s) => [...new Set(normalize(s).split(/[,、]/).filter(Boolean))]

  function evaluate(item) {
    if (!item.ask.trim()) throw Error('请填写用户问题。')
    if (!item.a.trim() || !item.b.trim()) throw Error('请填好 A、B 两版回答。')
    const yes = terms(item.yes)
    const no = terms(item.no)
    if (!yes.length && !no.length) throw Error('请至少设置一个关键词条件。')
    if (yes.some((word) => no.some((excluded) => word.includes(excluded))))
      throw Error('必含词中有禁用词，请检查条件是否冲突。')

    function score(answer) {
      const text = normalize(answer)
      const missing = yes.filter((word) => !text.includes(word))
      const forbidden = no.filter((word) => text.includes(word))
      const problems = []
      if (missing.length) problems.push('缺少「' + missing.join('」「') + '」')
      if (forbidden.length) problems.push('出现禁用词「' + forbidden.join('」「') + '」')
      return { pass: !problems.length, reason: problems.join('，') }
    }
    const a = score(item.a)
    const b = score(item.b)
    return { a, b, regression: a.pass && !b.pass, improved: !a.pass && b.pass }
  }

  function summarize(items) {
    const rows = items.map(evaluate)
    const passed = (key) => rows.filter((r) => r[key].pass).length
    const a = passed('a')
    const b = passed('b')
    const rate = (n) => (rows.length ? Math.round((1000 * n) / rows.length) / 10 : null)
    return {
      rows,
      a,
      b,
      rateA: rate(a),
      rateB: rate(b),
      change: rate(b - a),
      regressions: rows.filter((r) => r.regression).length,
      improvements: rows.filter((r) => r.improved).length,
    }
  }
  globalThis.CompareLab = { examples, evaluate, summarize }
})()
