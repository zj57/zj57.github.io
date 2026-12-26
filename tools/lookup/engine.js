// Offline retrieval exercise. All product details and support examples below are fictional.
;(() => {
  'use strict'

  const examples = [
    '录音转写｜点击「新建笔记」，选择「开始录音」。单次录音最长 90 分钟。点击「结束」后，小记会生成逐字转写稿。',
    '上传音频｜在首页选择「导入音频」。支持的文件格式为 MP3、M4A 和 WAV，每个文件不超过 100 MB。一次只能上传一个文件。',
    '修改发言人姓名｜在转写稿里点开「发言人 1」等标签，输入姓名。选择「替换全部」会同时修改本次会议中该发言人的所有段落。',
    '导出会议纪要｜打开纪要，点击右上角的「导出」。导出文件格式有 PDF 和 Markdown 两种。文件只包含纪要正文和待办清单。',
    '分享链接｜点击「分享」并复制只读链接。分享链接在创建 7 天后失效。要提前停止访问，可在原笔记中选择「关闭链接」。',
    '恢复误删笔记｜删除的笔记会在回收站保留 30 天。进入回收站选中笔记，点击「恢复」即可放回原来的文件夹。永久删除后无法找回。',
    '待办提醒｜在待办清单里指定负责人和截止日期。小记会在截止日当天上午 9 点向负责人发送站内提醒。未设置日期时不会提醒。',
    '原声回听｜打开转写稿，点击段落左侧的时间戳，即可从这段发言的起点播放原声。可在底部切换播放速度。',
  ]
  const questions = [
    { q: '单次录音最长能录多久？', expected: 0 },
    { q: '上传音频支持哪些文件格式？', expected: 1 },
    { q: '如何一次修改发言人的所有段落？', expected: 2 },
    { q: '会议纪要能导出成 PDF 吗？', expected: 3 },
    { q: '分享链接几天后失效？', expected: 4 },
    { q: '导出的 PDF 可以加密吗？', expected: null },
    { q: '小记能把会议纪要翻译成日语吗？', expected: null },
  ]

  // Keep word boundaries so unrelated words on either side of a stop word never form a pair.
  const fillers =
    /请问|请帮我|能不能|可不可以|可以|是否|怎么[样]?|怎样|如何|什么|哪[些里个]|为啥|几天|多久|一次|支持|小记|[的了呢吗呀么和与或在把]/gu
  function groups(text) {
    const parts = text.replace(fillers, ' ').match(/[\p{Script=Han}]+|[a-zA-Z0-9]+/gu) || []
    return parts
      .map((part) => {
        if (/^[a-zA-Z0-9]/.test(part)) return [part]
        const chars = Array.from(part)
        return chars.slice(1).map((next, i) => chars[i] + next)
      })
      .filter((part) => part.length)
  }

  // Retain the spelling of each matching word for highlights in the original text.
  function indexRow(text, index) {
    const sep = text.indexOf('｜')
    const terms = new Map()
    const add = (section, field) => {
      for (const raw of groups(section).flat()) {
        const word = raw.toLowerCase()
        if (!terms.has(word)) terms.set(word, { title: 0, body: 0, forms: new Set() })
        const entry = terms.get(word)
        entry[field]++
        entry.forms.add(raw)
      }
    }
    if (sep >= 0) add(text.slice(0, sep), 'title')
    add(text.slice(sep + 1), 'body')
    return { index, terms }
  }

  // Cache only the last collection. The snapshot also catches edits to the same array.
  let last
  function indexFor(lines) {
    if (last && last.lines.length === lines.length && lines.every((s, i) => s === last.lines[i]))
      return last
    const rows = []
    const idf = new Map()
    lines.forEach((line, index) => {
      if (!line.trim()) return
      const row = indexRow(line, index)
      rows.push(row)
      for (const word of row.terms.keys()) idf.set(word, (idf.get(word) || 0) + 1)
    })
    for (const [word, count] of idf) {
      idf.set(word, 1 + Math.log((1 + rows.length) / (1 + count)))
    }
    last = { lines: lines.slice(), rows, idf }
    return last
  }

  const frequency = (count) => (count ? 1 + Math.log(count) : 0)

  function search(lines, q) {
    const parts = groups(q).map((part) => part.map((word) => word.toLowerCase()))
    if (!parts.length) return []
    const words = [...new Set(parts.flat())]
    const { rows, idf } = indexFor(lines)
    const results = []
    for (const row of rows) {
      // Every phrase needs evidence in this row, and at least half the unique terms must occur.
      if (!parts.every((part) => part.some((word) => row.terms.has(word)))) continue
      const matched = words.filter((word) => row.terms.has(word))
      if (matched.length * 2 < words.length) continue
      let score = 0
      const terms = []
      for (const word of matched) {
        const { title, body, forms } = row.terms.get(word)
        score += idf.get(word) * (2 * frequency(title) + frequency(body))
        terms.push(...forms)
      }
      results.push({ index: row.index, terms, score })
    }
    return results.sort((a, b) => b.score - a.score || a.index - b.index).slice(0, 3)
  }

  globalThis.LookupLab = { examples, questions, search }
})()
