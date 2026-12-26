import { $, buttons, dataFile, notice, percent } from '../ui.js'
import { Warehouse, Agent, layouts, width, edit, size } from './model.js'

const names = { '#':'货架', '.':'通道', '+':'拥堵', S:'起点', G:'终点' }
let env, agent, reference, brush = '#', history = [], timer, replay
const cells = Array.from({length:size}, (_, i) => {
  const button = document.createElement('button')
  button.onclick = () => {
    const next = edit(env.cells,i,brush)
    if (next === env.cells) return
    history.push(env.cells)
    if (history.length > 40) history.shift()
    $('layout').value = 'custom'
    start(next)
  }
  $('cells').append(button)
  return button
})
function point(i) {
  return [5+(i%width)*10,5+Math.floor(i/width)*10]
}
function line(id, path) {
  $(id).setAttribute('points', path.map(point).join(' '))
}
function refresh() {
  const policy = agent.policy(), complete = policy.cost !== null
  const max = Math.log1p(Math.max(1,...agent.visits))
  const heat = $('heat').checked
  cells.forEach((cell, i) => {
    const tile = env.cells[i]
    const title = Math.floor(i / width + 1) + ' 行 ' + (i % width + 1) + ' 列 · ' + names[tile] +
      ' · 访问 ' + agent.visits[i] + ' 次'
    cell.dataset.tile = tile
    cell.title = title
    cell.setAttribute('aria-label', title)
    cell.textContent = tile === 'S' || tile === 'G' ? tile : ''
    if (heat && agent.visits[i]) cell.style.setProperty('--hot','rgba(62,185,238,' + (0.6 * Math.log1p(agent.visits[i]) / max) + ')')
    else cell.style.removeProperty('--hot')
  })
  line('path', agent.episode ? policy.path : [])
  line('optimal', $('baseline').checked && reference ? reference.path : [])
  $('best').textContent = reference?.cost ?? '无路'
  $('cost').textContent = policy.cost ?? '—'
  $('epoch').textContent = agent.episode
  const rate = agent.recent.reduce((a,b) => a+b,0) / Math.max(1,agent.recent.length)
  $('success').value = rate * 100
  $('rate').textContent = agent.episode ? percent(rate) : '—'
  $('compare').textContent = !reference ? '终点不可达，请清除部分货架。' :
    !complete ? '尚未学出连通路线。' :
    '共 ' + (policy.path.length-1) + ' 步，' + (policy.cost === reference.cost ?
      '已达到最低成本。' : '比最低成本高 ' + (policy.cost-reference.cost) + '。')
  $('play').disabled = !complete || Boolean(timer)
  $('undo').disabled = !history.length
  $('train').disabled = !reference
}
function stopPlay() {
  clearInterval(replay)
  replay = null
  $('bot').setAttribute('hidden','')
  $('play').textContent = '回放'
}
function stop() {
  clearInterval(timer)
  timer = null
  $('train').textContent = '训练 500 回合'
  stopPlay()
}
function start(map, saved, warm = 0) {
  stop()
  notice()
  env = saved ? saved.env : new Warehouse(map, Number($('penalty').value))
  reference = env.shortest()
  agent = saved || new Agent(env)
  for (let i = 0; i < warm; i++) agent.train()
  $('state').textContent = saved ? '策略已恢复。' : warm ? '示例已在本机训练 500 回合。' :
    reference ? '策略已重置，请开始训练。' : '编辑地图后再试。'
  refresh()
}
$('train').onclick = () => {
  if (timer) {
    stop()
    $('state').textContent = '训练已暂停。'
    return refresh()
  }
  stopPlay()
  $('train').textContent = '暂停训练'
  $('state').textContent = '正在探索不同的通行路线。'
  let done = 0
  timer = setInterval(() => {
    for (let i = 0; i < 10; i++) agent.train(+$('explore').value / 100)
    done += 10
    if (done === 500) {
      stop()
      $('state').textContent = '本次训练结束，可回放或继续训练。'
    }
    refresh()
  }, 45)
}
$('play').onclick = () => {
  if (replay) return stopPlay()
  const { path } = agent.policy()
  let i = 0
  $('play').textContent = '停止'
  function step() {
    if (i >= path.length) return stopPlay()
    const [x,y] = point(path[i++])
    $('bot').setAttribute('cx',x)
    $('bot').setAttribute('cy',y)
    $('bot').removeAttribute('hidden')
  }
  step()
  replay = setInterval(step,160)
}
buttons('brush', value => { brush = value })
$('undo').onclick = () => start(history.pop())
$('reset').onclick = () => start(env.cells)
$('layout').onchange = () => {
  history = []
  start(layouts[$('layout').value].join(''))
}
$('baseline').onchange = $('heat').onchange = refresh
$('penalty').oninput = () => { $('penaltyV').textContent = $('penalty').value }
$('penalty').onchange = () => start(env.cells)
$('explore').oninput = () => { $('exploreV').textContent = $('explore').value + '%' }
dataFile('zj57-route', () => ({...agent.save(), explore:+$('explore').value}), record => {
  const loaded = Agent.load(record)
  if (!Number.isInteger(record.explore) || record.explore < 1 || record.explore > 85) throw Error()
  history = []
  $('layout').value = 'custom'
  $('penalty').value = loaded.env.penalty
  $('explore').value = record.explore
  $('penalty').oninput()
  $('explore').oninput()
  start(null,loaded)
})
start(layouts[0].join(''),null,500)
