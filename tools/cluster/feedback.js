// 方法参考 scikit-learn 文档聚类示例。本文件独立实现中文分词、稀疏向量及球面聚类。
// https://github.com/scikit-learn/scikit-learn/blob/main/examples/text/plot_document_clustering.py
;(() => {
  'use strict'

  const examples = [
    '线上开会时，转写总把客户的公司名识别错。',
    '团队待办没法分配给同事，只能记到自己名下。',
    '导出 PDF 后，会议纪要里的表格挤成了一列。',
    '讨论里夹着英文缩写，语音转写识别成了中文。',
    '导出 Markdown 时卡在九成，等了十分钟也没结束。',
    '想把同一条待办分配给两个人一起跟进。',
    '两个人同时说话，转写会把发言人识别成同一个。',
    '手机端导出会议纪要，下载的文件一片空白。',
    '上周分配出去的待办改了负责人，原同事还在收到提醒。',
    '希望支持批量导出多场会议的纪要。',
    '录音有点杂音，转写就识别不出产品型号。',
    '从会议纪要生成的待办，需要逐条分配负责人，太费时间。',
  ]

  // 在连续汉字内部取相邻两个字，标点两侧不拼词。英文缩写与版本号按整词处理。
  const common = new Set([
    '这个',
    '那个',
    '两个',
    '一个',
    '个人',
    '同一',
    '可以',
    '希望',
    '感觉',
    '需要',
    '已经',
    '会议',
  ])
  function counts(line) {
    const words = new Map()
    const add = (word) => words.set(word, (words.get(word) || 0) + 1)
    const text = String(line ?? '')
      .normalize('NFKC')
      .toLowerCase()
    for (const token of text.match(/\p{Script=Han}+|[a-z]+[a-z0-9]*/gu) || []) {
      if (/^[a-z]/.test(token)) add(token)
      else {
        const chars = Array.from(token)
        for (let i = 1; i < chars.length; i++) add(chars[i - 1] + chars[i])
      }
    }
    return words
  }

  function unit(vector) {
    let sum = 0
    for (const value of vector.values()) sum += value * value
    const norm = Math.sqrt(sum) || 1
    for (const [word, value] of vector) vector.set(word, value / norm)
    return vector
  }

  function center(rows) {
    const vector = new Map()
    for (const { words } of rows) {
      for (const [word, value] of words) vector.set(word, (vector.get(word) || 0) + value)
    }
    return unit(vector)
  }

  function similarity(a, b) {
    let score = 0
    for (const [word, value] of a) score += value * (b.get(word) || 0)
    return score
  }

  // 先选最接近全体均值的样本，后续优先选择已有中心尚未覆盖的代表样本。
  function seeds(rows, limit) {
    const average = center(rows)
    const ranks = rows.map((row) => similarity(row.words, average))
    const nearest = rows.map(() => 0)
    const result = []
    while (result.length < limit) {
      let best = -1
      let max = 1e-10
      for (let i = 0; i < rows.length; i++) {
        const score = ranks[i] * (1 - nearest[i])
        if (score > max) {
          best = i
          max = score
        }
      }
      if (best < 0) break // 重复向量不拆成多个空主题
      const next = rows[best].words
      result.push(next)
      rows.forEach((row, i) => {
        nearest[i] = Math.max(nearest[i], similarity(row.words, next))
      })
    }
    return result
  }

  function describe(rows) {
    const weights = center(rows)
    const hits = new Map()
    for (const { words } of rows) {
      for (const word of words.keys()) hits.set(word, (hits.get(word) || 0) + 1)
    }
    const ranked = [...weights.keys()].sort(
      (a, b) => weights.get(b) * hits.get(b) - weights.get(a) * hits.get(a),
    )
    // 只显示共同词，避免把跨词边界的零散片段当成主题。
    const keywords = ranked
      .filter(
        (term, i) =>
          i === 0 ||
          (hits.get(term) >= Math.max(2, rows.length * 0.6) &&
            !common.has(term) &&
            !/[的了]/.test(term)),
      )
      .slice(0, 5)
    const label = keywords
      .slice(0, 2)
      .filter((word, i) => i === 0 || hits.get(word) >= Math.max(2, rows.length * 0.65))
      .join(' · ')
    return { label, keywords, indices: rows.map((row) => row.index) }
  }

  function cluster(lines, k = 3) {
    if (!Array.isArray(lines)) throw new TypeError('反馈应为字符串数组')
    const maxGroups = Math.max(2, Math.min(6, Math.trunc(Number(k)) || 3))
    const rows = []
    const skipped = []
    const df = new Map()
    for (let index = 0; index < lines.length; index++) {
      const words = counts(lines[index])
      if (!words.size) skipped.push(index)
      else {
        rows.push({ index, words, group: -1 })
        for (const word of words.keys()) df.set(word, (df.get(word) || 0) + 1)
      }
    }
    for (const { words } of rows) {
      for (const [word, tf] of words) {
        const idf = 1 + Math.log((1 + rows.length) / (1 + df.get(word)))
        // 弱化会议场景通用词、数量词与虚词，避免它们掩盖真正的问题。
        const scale = common.has(word) || /[的了]/.test(word) ? 0.2 : 1
        words.set(word, (1 + Math.log(tf)) * idf * scale)
      }
      unit(words)
    }
    const limit = maxGroups - Number(skipped.length > 0)
    let centers = seeds(rows, limit)
    let groups = []
    for (let pass = 0; pass < 20 && centers.length; pass++) {
      groups = centers.map(() => [])
      let changed = false
      for (const row of rows) {
        let best = 0
        let score = -1
        centers.forEach((candidate, i) => {
          const match = similarity(row.words, candidate)
          if (match > score) {
            score = match
            best = i
          }
        })
        if (row.group !== best) changed = true
        row.group = best
        groups[best].push(row)
      }
      groups = groups.filter((group) => group.length)
      if (!changed) break
      centers = groups.map(center)
    }
    const result = groups
      .map(describe)
      .sort((a, b) => b.indices.length - a.indices.length || a.indices[0] - b.indices[0])
    if (skipped.length) result.push({ label: '待复核', keywords: [], indices: skipped })
    return result
  }

  globalThis.FeedbackLab = { cluster, examples }
})()
