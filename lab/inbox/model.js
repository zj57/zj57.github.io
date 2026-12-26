// Bernoulli document frequencies and Laplace smoothing ported from naive-bayes (Unlicense).
export const teams = ['账号权限', '订单计费', '产品故障', '功能建议']
export const seed = [
  ['换手机后登录不上账号', '账号忘记密码如何找回', '收不到登录验证码', '邀请同事加入团队没有权限',
    '管理员如何修改成员权限', '忘记密码无法登录', '登录设备需要身份验证', '如何注销账号解除手机绑定',
    '能帮我重置账号密码吗', '手机号换了无法验证身份', '无法访问团队空间提示权限不足', '登录验证码一直没收到'],
  ['订单重复扣款怎么退费', '会员到期了在哪里续费', '如何申请电子发票', '取消自动续费订阅',
    '支付成功订单没到账', '重复支付了两次请退款', '公司需要开增值税发票', '套餐价格和收费标准',
    '订阅了一个月需要退款', '银行卡被扣款两次', '开票抬头需要修改', '在哪里查看付款订单记录'],
  ['点击导出就闪退', '上传图片一直失败提示错误', '打开应用白屏无法使用', '文件同步失败',
    '导出 PDF 报错导致崩溃', '上传文件卡住进度条不动', '保存后内容丢失了', '网络正常但页面一直加载',
    '点击保存程序就闪退', '升级后出现黑屏卡顿', '导出文档时程序崩溃', '打开页面显示服务器错误'],
  ['希望支持批量导出', '建议增加深色模式', '能否新增快捷键功能', '希望支持多语言翻译',
    '建议加入自定义模板', '请增加批量删除功能', '能不能支持自动生成摘要', '希望增加离线编辑模式',
    '建议新增夜间模式保护眼睛', '可否加入批量下载图片', '希望增加标签筛选', '能否支持自定义主题颜色'],
].flatMap((list, label) => list.map(text => ({ text, label })))

export const examples = [
  '我的手机换了，收不到登录验证码',
  '上周买的会员重复扣款两次，能退款吗',
  '希望能增加批量导出和自动摘要',
  '上传图片之后页面一直白屏',
  '请问周末有人值班吗',
  '开票后导出发票时闪退了',
]

const stop = new Set('我你他的地了呢吗啊就都好在请可以一是不有和要能还帮这')
export function features(text) {
  const terms = new Set()
  const parts = text.normalize('NFKC').toLowerCase().match(/[\p{Script=Han}]+|[a-z0-9]+/gu) || []
  for (const token of parts) {
    if (/^[a-z0-9]/.test(token)) {
      if (token.length >= 2) terms.add(token)
      continue
    }
    const chars = Array.from(token)
    for (let i = 0; i < chars.length; i++) {
      if (!stop.has(chars[i])) terms.add(chars[i])
      if (i) terms.add(chars[i - 1] + chars[i])
    }
  }
  return terms
}

export function validRow(row) {
  return row && Number.isInteger(row.label) && row.label >= 0 && row.label < teams.length
    && typeof row.text === 'string' && row.text.trim().length > 0 && row.text.length <= 300
}

export function train(rows) {
  const sizes = teams.map(() => 0)
  const freq = new Map()
  for (const row of rows) {
    if (!validRow(row)) throw Error('训练样本的文本或标签无效')
    sizes[row.label]++
    for (const word of features(row.text)) {
      if (!freq.has(word)) freq.set(word, teams.map(() => 0))
      freq.get(word)[row.label]++
    }
  }
  // Start with all terms absent. Add log odds only for observed features.
  const base = sizes.map(n => Math.log((n + 1) / (rows.length + teams.length)))
  const weights = new Map()
  for (const [word, counts] of freq) {
    const values = counts.map((count, i) => {
      const p = (count + 1) / (sizes[i] + 2)
      base[i] += Math.log1p(-p)
      return Math.log(p / (1 - p))
    })
    weights.set(word, values)
  }
  function predict(text) {
    const terms = [...features(text)].filter(key => weights.has(key))
    const scores = base.slice()
    for (const term of terms) weights.get(term).forEach((v, i) => { scores[i] += v })
    const order = scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a])
    const [first, next] = order
    // Correlated characters and bigrams can make raw posteriors overconfident.
    // Display relative scores with a fixed temperature, not calibrated probabilities.
    const exp = scores.map(v => Math.exp((v - scores[first]) / 2.2))
    const total = exp.reduce((a,b) => a + b, 0)
    const ranking = order.map(label => ({ label, score: exp[label] / total }))
    const reasons = terms.map(term => ({
      term, value: weights.get(term)[first] - weights.get(term)[next],
    })).filter(r => r.value > 0.05).sort((a,b) => b.value - a.value).slice(0, 6)
    return { text, label: first, score: ranking[0].score, ranking, reasons, hits: terms.length }
  }
  return { sizes, predict, vocabulary: weights.size }
}

export function needsReview(row, threshold) {
  return row.hits < 2 || row.score < threshold || !row.reasons.length
}

export function validate(rows) {
  const matrix = teams.map(() => teams.map(() => 0))
  const wrong = []
  // Stratify by category. Identical messages always stay on the same side.
  const counts = teams.map(() => 0), groups = new Map()
  const folds = rows.map(row => {
    if (!groups.has(row.text)) groups.set(row.text, counts[row.label]++ % 4)
    return groups.get(row.text)
  })
  for (let fold = 0; fold < 4; fold++) {
    const m = train(rows.filter((_, i) => folds[i] !== fold))
    rows.forEach((row, i) => {
      if (folds[i] !== fold) return
      const prediction = m.predict(row.text).label
      matrix[row.label][prediction]++
      if (prediction !== row.label) wrong.push({ ...row, prediction })
    })
  }
  return { matrix, wrong, accuracy: 1 - wrong.length / rows.length }
}

export function datasets(custom) {
  if (!Array.isArray(custom) || custom.length > 200 || !custom.every(validRow)) throw Error('样本格式无效，最多导入 200 条')
  const map = new Map(seed.map(s => [s.text, s]))
  for (const {text, label} of custom) map.set(text.trim(), { text: text.trim(), label })
  return [...map.values()]
}

export function csv(results, threshold) {
  const quote = value => {
    let text = String(value)
    if (/^\s*[=+@-]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text
    return '"' + text.replaceAll('"', '""') + '"'
  }
  const rows = results.map(row => [row.text, teams[row.label], (row.score * 100).toFixed(1) + '%',
    needsReview(row, threshold) ? '人工复核' : '建议分流', row.reasons.map(r => r.term).join(' / ')])
  return '\uFEFF' + [['工单', '建议分类', '相对得分', '处理', '特征'], ...rows]
    .map(row => row.map(quote).join(',')).join('\r\n')
}
