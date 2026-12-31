import { css, generate, initial, repair, roles, threshold, tokens } from './model.js'
import { contrast, decode, download, encode, labelColor, rgb, valid } from '../assets/chroma.js'

const $ = id => document.getElementById(id)
const past = []
let colors = decode(location.hash) || [...initial]
let locked = roles.map(() => false)
let toastTimer

function notice(message) {
  clearTimeout(toastTimer)
  $('toast').textContent = message
  $('toast').hidden = false
  toastTimer = setTimeout(() => { $('toast').hidden = true }, 2400)
}

async function copy(text, message) {
  try {
    await navigator.clipboard.writeText(text)
    notice(message)
  } catch {
    const field = $('manual').querySelector('textarea')
    field.value = text
    $('manual').showModal()
    field.select()
  }
}

function remember() {
  past.push({ colors: [...colors], locked: [...locked] })
  if (past.length > 50) past.shift()
}

function setColors(next) {
  if (next.some((c, i) => c !== colors[i])) remember()
  colors = next
  render()
}

const swatches = roles.map((role, i) => {
  const swatch = $('swatch').content.firstElementChild.cloneNode(true)
  const lock = swatch.querySelector('.lock')
  const picker = swatch.querySelector('[type=color]')
  const code = swatch.querySelector('[type=text]')
  const button = swatch.querySelector('.copy')
  const title = swatch.querySelector('.edit span')
  title.textContent = role
  picker.setAttribute('aria-label', '选择' + role + '颜色')
  code.setAttribute('aria-label', role + '十六进制色值')
  button.title = '复制' + role + '色值'
  button.setAttribute('aria-label', button.title)
  button.onclick = () => copy(colors[i], '已复制 ' + colors[i])
  lock.onclick = () => {
    remember()
    locked[i] = !locked[i]
    render()
  }
  picker.onchange = () => setColors(colors.with(i, picker.value.toUpperCase()))
  code.onfocus = () => code.select()
  code.onkeydown = event => {
    if (event.key === 'Escape') code.value = colors[i]
    if (['Escape', 'Enter'].includes(event.key)) code.blur()
  }
  code.onblur = () => {
    let value = code.value.trim().toUpperCase().replace(/^#/, '')
    if (value.length === 3) value = value.replace(/./g, '$&$&')
    if (valid('#' + value)) setColors(colors.with(i, '#' + value))
    else {
      code.value = colors[i]
      notice('请输入 3 位或 6 位十六进制色值')
    }
  }
  $('swatches').append(swatch)
  return { swatch, lock, picker, code }
})

function render() {
  swatches.forEach(({ swatch, lock, picker, code }, i) => {
    const c = colors[i]
    swatch.style.background = c
    swatch.style.color = labelColor(c)
    picker.value = code.value = c
    swatch.querySelector('.rgb').textContent = 'RGB  ' + rgb(c).join('  ')
    picker.title = '选择' + roles[i] + '颜色'
    lock.title = (locked[i] ? '解锁' : '锁定') + roles[i]
    lock.setAttribute('aria-label', lock.title)
    lock.setAttribute('aria-pressed', locked[i])
    lock.querySelector('use').setAttribute('href', '../assets/design-icons.svg#' + (locked[i] ? 'lock' : 'unlock'))
    $('card').style.setProperty('--' + tokens[i], c)
  })
  const low = []
  $('ratings').querySelectorAll('strong').forEach((label, i) => {
    const ratio = contrast(colors[i], colors[4])
    const pass = ratio >= threshold
    // Never round a failing result up to the threshold in the UI.
    label.textContent = (Math.floor(ratio * 100) / 100).toFixed(2) + ' : 1'
    label.classList.toggle('low', !pass)
    label.setAttribute('aria-label', label.textContent + (pass ? ' 通过' : ' 偏低'))
    if (!pass) low.push(i)
  })
  $('advice').textContent = low.some(i => locked[i])
    ? '对比度偏低的颜色已锁定。解锁后可自动校正，也可以直接修改背景。'
    : '按 WCAG AA 普通文字标准检查，两组对比度都应达到 4.5 : 1。'
  $('fix').disabled = !low.some(i => !locked[i])
  $('shuffle').disabled = locked.every(Boolean)
  $('undo').disabled = !past.length
  $('trace').href = '../trace/' + encode(colors)
  history.replaceState(null, '', encode(colors))
}

$('shuffle').onclick = () => setColors(generate($('mode').value, colors, locked))
$('undo').onclick = () => {
  const state = past.pop()
  if (!state) return
  colors = state.colors
  locked = state.locked
  render()
}
$('fix').onclick = () => setColors(repair(colors, locked))
$('link').onclick = () => copy(location.href, '已复制配色链接')
$('copy').onclick = () => copy(css(colors), '已复制 5 个 CSS 变量')
$('download').onclick = () => download(new Blob([css(colors)], { type: 'text/css' }), 'zj57-palette.css')
$('next').onclick = () => {
  const hills = $('hills').hasAttribute('hidden')
  $('sail').toggleAttribute('hidden', hills)
  $('hills').toggleAttribute('hidden', !hills)
  $('issue').textContent = '周末旅行　/　' + (hills ? '02' : '01')
  $('title').textContent = hills ? '山间一日' : '海岸来信'
  $('caption').textContent = hills ? '穿过松林，在山顶等最后一束光。' : '在潮水退去之前，沿着海岸线走一段。'
}
window.addEventListener('hashchange', () => {
  const next = decode(location.hash)
  if (next) setColors(next)
})
render()
