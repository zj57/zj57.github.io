import { $, notice, buttons, dataFile, download, item, percent } from '../ui.js'
import { teams, train, examples, needsReview, validate, datasets, csv } from './model.js'

let custom = [], previous = [], model, results = [], selection = 0, filter = 'all', analyzed = null
const threshold = () => Number($('threshold').value) / 100
const lines = () => $('queue').value.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
const review = row => needsReview(row,threshold())
const displayed = score => score < 1 && score > .99949 ? '>99.9%' : percent(score)
for (const [i, team] of teams.entries()) $('team').add(new Option(team,i))

function evaluate(rows) {
  const {matrix, wrong, accuracy} = validate(rows)
  $('size').textContent = rows.length
  $('vocab').textContent = model.vocabulary
  $('accuracy').textContent = percent(accuracy)
  const head = document.createElement('tr')
  head.append(...['分类',...teams].map(t => item('th',t)))
  $('matrix').replaceChildren(head,...matrix.map((line,i) => {
    const tr = document.createElement('tr')
    tr.append(item('th',teams[i]),...line.map((v,j) => item('td',v,i===j?'hit':'')))
    return tr
  }))
  $('errors').replaceChildren(...wrong.map(r => {
    const p = item('p',r.text)
    p.append(item('span',teams[r.label] + ' → ' + teams[r.prediction]))
    return p
  }))
  if (!wrong.length) $('errors').textContent = '本次验证没有错分样本。'
}
function learn() {
  const rows = datasets(custom)
  model = train(rows)
  evaluate(rows)
  $('undo').disabled = !previous.length
  $('clear').disabled = !custom.length
  $('changes').textContent = custom.length ? '已纳入 ' + custom.length + ' 条人工样本，刷新前请导出。' : '使用 48 条虚构工单训练。'
}

function explain(index) {
  selection = index
  const row = results[index]
  $('subject').textContent = row?.text || '请选择一条已分类的工单。'
  $('scores').replaceChildren()
  $('reasons').replaceChildren()
  $('correct').disabled = $('team').disabled = !row
  if (!row) return
  for (const { label, score } of row.ranking) {
    const line = item('div',''), bar = item('div',''), fill = item('i','')
    fill.style.width = score * 100 + '%'
    bar.append(fill)
    line.append(item('span',teams[label]),bar,item('code',displayed(score)))
    $('scores').append(line)
  }
  for (const why of row.reasons) $('reasons').append(item('span',why.term))
  if (!row.reasons.length) $('reasons').append(item('span','缺少可区分的特征'))
  $('team').value = String(row.label)
}

function list() {
  const visible = results.map((_,i) => i).filter(i => filter === 'all' || review(results[i]))
  if (!visible.includes(selection)) selection = visible[0] ?? -1
  $('summary').textContent = results.length ? '共 ' + results.length + ' 条 · ' + results.filter(review).length + ' 条待复核' : '分流结果'
  $('rows').replaceChildren(...visible.map(i => {
    const row = results[i]
    const button = item('button','','ticket')
    button.setAttribute('aria-pressed',i===selection)
    button.append(item('span',row.text),item('span',teams[row.label]),item('code',displayed(row.score)),
      item('span',review(row)?'待复核':'可分流',review(row)?'flag review':'flag'))
    button.onclick = () => {
      for (const b of $('rows').children) b.setAttribute('aria-pressed',b===button)
      explain(i)
      if (innerWidth <= 870) $('subject').closest('aside').scrollIntoView({block:'nearest'})
    }
    return button
  }))
  if (!visible.length) $('rows').append(item('p',results.length ? '没有需要复核的工单。' : '请点击批量分类。','hint'))
  $('csv').disabled = !results.length
  explain(selection)
}
function classify() {
  const texts = lines()
  notice()
  if (!texts.length || texts.length > 100 || texts.some(s => s.length > 300)) {
    notice('请输入 1 至 100 条工单，每行一条，每条最多 300 字。')
    return
  }
  results = texts.map(model.predict)
  analyzed = $('queue').value
  list()
}
function edited() {
  $('count').textContent = lines().length + ' / 100 条 · 每行一条，最多 300 字'
  if (analyzed !== null) {
    results = []
    analyzed = null
    list()
  }
}
function change(next) {
  previous.push(custom)
  if (previous.length > 30) previous.shift()
  custom = next
  learn()
  if (analyzed !== null) classify()
}
$('correct').onclick = () => {
  const {text} = results[selection]
  const label = +$('team').value
  const next = custom.filter(v => v.text !== text)
  if (next.length >= 200) return notice('已达 200 条人工样本上限。')
  change([...next,{text,label}])
  $('changes').textContent = '已按「' + teams[label] + '」重新训练。当前人工样本 ' + custom.length + ' 条。'
}
$('undo').onclick = () => {
  custom = previous.pop()
  learn()
  if (analyzed !== null) classify()
}
$('clear').onclick = () => change([])
$('threshold').oninput = () => { $('level').textContent = $('threshold').value + '%'; list() }
buttons('filter',value => { filter = value; list() })
$('queue').oninput = edited
$('run').onclick = () => {
  $('filter').firstElementChild.click()
  selection = 0
  classify()
}
$('demo').onclick = () => {
  $('queue').value = examples.join('\n')
  edited()
  $('run').click()
}
$('csv').onclick = () => download(new Blob([csv(results,threshold())], {type:'text/csv;charset=utf-8'}),'zj57-inbox.csv')
dataFile('zj57-inbox', () => ({kind:'zj57-inbox-v1',custom}), record => {
  if (record.kind !== 'zj57-inbox-v1') throw Error()
  datasets(record.custom)
  change(record.custom.map(({text,label}) => ({text:text.trim(),label})))
})
learn()
$('threshold').oninput()
$('demo').click()
