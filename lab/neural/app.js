import { $, percent, dataFile, buttons, notice } from '../ui.js'
import { Network, samples, shapes } from './model.js'

const plot = $('plot')
const ctx = plot.getContext('2d')
const field = document.createElement('canvas')
field.width = 160
field.height = 116
const heat = field.getContext('2d')
const pixels = heat.createImageData(field.width, field.height)
let net, train, test, cursor, timer, edits = [], losses = [], brush = '0'
const noise = () => Number($('noise').value) / 100
const rate = () => Number($('rate').value)

function draw() {
  const w = plot.width, h = plot.height
  for (let i = 0; i < pixels.data.length; i += 4) {
    const x = ((i / 4) % field.width + 0.5) / field.width * 2 - 1
    const y = 1 - (Math.floor(i / 4 / field.width) + 0.5) / field.height * 2
    const p = net.predict(x, y)
    const edge = 120 * Math.exp(-((p - 0.5) ** 2) * 120)
    pixels.data[i] = 9 + 119 * p + edge
    pixels.data[i+1] = 70 - 19 * p + edge
    pixels.data[i+2] = 137 - 110 * p + edge
    pixels.data[i+3] = 255
  }
  heat.putImageData(pixels, 0, 0)
  ctx.drawImage(field, 0, 0, w, h)
  ctx.lineWidth = 1
  ctx.strokeStyle = '#cfeaff28'
  for (let i = 1; i < 10; i++) {
    ctx.beginPath()
    ctx.moveTo(w*i/10, 0); ctx.lineTo(w*i/10,h)
    ctx.moveTo(0, h*i/10); ctx.lineTo(w,h*i/10)
    ctx.stroke()
  }
  const radius = Math.max(3.5, w / 185)
  for (const p of train) {
    ctx.beginPath()
    ctx.arc((p.x+1)*w/2,(1-p.y)*h/2,radius,0,Math.PI*2)
    ctx.fillStyle = p.label ? '#ffae61' : '#54deff'
    ctx.fill()
    ctx.strokeStyle = '#050b19'
    ctx.lineWidth = radius * 0.32
    ctx.stroke()
  }
  if (cursor) {
    const x = (cursor.x+1)*w/2, y = (1-cursor.y)*h/2
    const odds = net.predict(cursor.x,cursor.y)
    ctx.strokeStyle = 'white'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x-12, y); ctx.lineTo(x+12, y)
    ctx.moveTo(x, y-12); ctx.lineTo(x, y+12)
    ctx.stroke()
    $('probe').textContent = '蓝 ' + percent(1-odds) + '　橙 ' + percent(odds)
  } else $('probe').textContent = train.length + ' 个训练点 · 160 个测试点'
}

function report() {
  const fit = net.score(train)
  $('epoch').textContent = net.epoch + ' 轮'
  $('fit').textContent = percent(fit.accuracy)
  $('test').textContent = percent(net.score(test).accuracy)
  $('loss').textContent = fit.loss.toFixed(4)
  $('undo').disabled = edits.length === 0
  const chart = $('chart').getContext('2d')
  chart.clearRect(0,0,580,130)
  let max = Math.max(0.05,...losses)
  chart.beginPath()
  losses.forEach((loss,i) => chart.lineTo(i * 578 / Math.max(1,losses.length-1),124-loss/max*116))
  chart.strokeStyle = '#77e6ff'
  chart.lineWidth = 3
  chart.stroke()
  chart.lineTo(580,130); chart.lineTo(0,130); chart.closePath()
  chart.fillStyle = '#75edff16'; chart.fill()
  draw()
}

function stop(message) {
  clearInterval(timer)
  timer = null
  $('train').textContent = net.epoch ? '继续训练' : '开始训练'
  $('state').textContent = message
}
function tick() {
  net.train(train,rate())
  losses.push(net.score(train).loss)
  if (losses.length > 240) losses.shift()
}
function reset(rebuild, warm = 0) {
  notice()
  if (rebuild) {
    train = samples($('shape').value,noise(),216,23)
    test = samples($('shape').value,noise(),160,328)
    edits = []
  }
  net = new Network(+$('units').value, $('expand').checked)
  losses = [net.score(train).loss]
  for (let i = 0; i < warm; i++) tick()
  stop(warm ? '已在本机预训练 32 轮，可重新初始化。' : '权重已重置，点击开始训练。')
  report()
}
function changePoint(p) {
  if (brush === 'erase') {
    if (train.length <= 2) return notice('至少保留两个样本。')
    const distances = train.map(v => (v.x-p.x)**2 + (v.y-p.y)**2)
    const closest = Math.min(...distances)
    if (closest > 0.0225) return notice('请在样本点附近擦除。')
    edits.push(train)
    train = train.filter((_,i) => i !== distances.indexOf(closest))
  } else {
    if (train.length >= 600) return notice('最多支持 600 个训练样本。')
    edits.push(train)
    train = [...train, { ...p, label: Number(brush) }]
  }
  if (edits.length > 50) edits.shift()
  edited()
}
function edited() {
  notice()
  stop('样本已改变，继续训练以更新分类边界。')
  losses = [net.score(train).loss]
  report()
}
function point(e) {
  const rect = plot.getBoundingClientRect()
  return { x: 2*(e.clientX-rect.left)/rect.width-1, y: 1-2*(e.clientY-rect.top)/rect.height }
}
plot.onclick = e => changePoint(point(e))
plot.onpointermove = e => { cursor = point(e); draw() }
plot.onpointerleave = () => { cursor = null; draw() }
plot.onkeydown = e => {
  if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(e.key)) return
  e.preventDefault()
  cursor ||= { x: 0, y: 0 }
  if (e.key === 'Enter') return changePoint(cursor)
  const dim = ['ArrowLeft','ArrowRight'].includes(e.key) ? 'x' : 'y'
  const step = ['ArrowRight','ArrowUp'].includes(e.key) ? 0.05 : -0.05
  cursor[dim] = Math.max(-1,Math.min(1,cursor[dim]+step))
  draw()
}
buttons('brush', value => { brush = value })
$('undo').onclick = () => { train = edits.pop(); edited() }
$('train').onclick = () => {
  if (timer) return stop('训练已暂停。')
  $('train').textContent = '暂停训练'
  $('state').textContent = '训练中，每次最多追加 200 轮。'
  let count = 0
  timer = setInterval(() => {
    tick()
    report()
    if (++count >= 200) stop('本次训练完成。')
  }, 60)
}
$('step').onclick = () => { tick(); stop('已训练一轮。'); report() }
$('reset').onclick = () => reset(false)
$('shape').onchange = () => reset(true)
$('expand').onchange = () => reset(false)
for (const id of ['units','noise']) {
  $(id).oninput = () => { $(id+'V').textContent = $(id).value + (id === 'noise' ? '%' : '') }
  $(id).onchange = () => reset(id === 'noise')
  $(id).oninput()
}
dataFile('zj57-neural', () => ({
  kind:'zj57-neural-v1', net:net.snapshot(), shape:$('shape').value, noise:noise(), rate:rate(), train,
}), record => {
  if (record.kind !== 'zj57-neural-v1' || !shapes.includes(record.shape) ||
      ![0.005,0.025,0.08].includes(record.rate) || !Number.isFinite(record.noise) || record.noise < 0 || record.noise > .4 ||
      !Array.isArray(record.train) || record.train.length < 2 || record.train.length > 600 ||
      record.train.some(p => ![0,1].includes(p.label) || ![p.x,p.y].every(v => Number.isFinite(v) && Math.abs(v) <= 1))) throw Error()
  const loaded = Network.restore(record.net)
  if (loaded.units % 2) throw Error()
  net = loaded
  stop('已载入模型，继续训练会使用新的优化器状态。')
  train = record.train
  edits = []
  $('shape').value = record.shape
  $('rate').value = String(record.rate)
  $('noise').value = Math.round(record.noise * 100)
  $('units').value = net.units
  $('expand').checked = net.expand
  $('noise').oninput()
  $('units').oninput()
  test = samples(record.shape,noise(),160,328)
  losses = [net.score(train).loss]
  report()
})
reset(true,32)
new ResizeObserver(() => {
  plot.width = Math.round(plot.clientWidth * Math.min(2, devicePixelRatio))
  plot.height = Math.round(plot.clientHeight * Math.min(2, devicePixelRatio))
  draw()
}).observe(plot)
