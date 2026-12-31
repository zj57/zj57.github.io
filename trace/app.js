import { decode, encode, download } from '../assets/chroma.js'
import { workingSize, svgText, spread } from './model.js'

const $ = id => document.getElementById(id)
const canvas = $('raster')
const stage = $('stage')
let mode = 'split', detail = 'balanced', ready = false
let worker, debounce, timeout, blob, previewURL, result
let revision = 0, fileRequest = 0
let imported = decode(location.hash), colors = [], customized = false

function warn(message = '') {
  $('warning').hidden = !message
  $('warning').textContent = message
}

function select(group, value) {
  for (const button of $(group).children) {
    button.setAttribute('aria-pressed', button.dataset.mode === value)
  }
}

function show() {
  stage.dataset.show = result ? mode : 'source'
  $('vector').hidden = !result
  select('view', mode)
  for (const button of $('view').children) button.disabled = !result && button.dataset.mode !== 'source'
  $('download').disabled = !blob
  $('restore').disabled = !result || !customized
  $('send').hidden = !result
}

function paint() {
  if (!result) return
  blob = new Blob([svgText(result, colors)], { type: 'image/svg+xml' })
  if (previewURL) URL.revokeObjectURL(previewURL)
  previewURL = URL.createObjectURL(blob)
  $('vector').src = previewURL
  const paths = result.layers.reduce((total, layer) => total + layer.count, 0)
  $('stats').textContent = paths + ' 个轮廓 · ' + (blob.size / 1024).toFixed(1) + ' KB'
  $('send').href = '../palette/' + encode(spread(colors, 5))
  show()
}

function swatches() {
  $('layerCount').textContent = colors.length + ' 个图层'
  $('colors').replaceChildren(...colors.map((color, i) => {
    const label = document.createElement('label')
    const picker = document.createElement('input')
    const value = document.createElement('span')
    value.textContent = label.title = color
    label.style.setProperty('--layer', color)
    picker.type = 'color'
    picker.value = color
    picker.setAttribute('aria-label', '修改图层 ' + (i + 1) + ' 的颜色')
    picker.oninput = () => {
      colors[i] = picker.value.toUpperCase()
      value.textContent = label.title = colors[i]
      label.style.setProperty('--layer', colors[i])
      customized = true
      if (mode === 'source') mode = 'svg'
      paint()
    }
    label.append(picker, value)
    return label
  }))
  paint()
}

function finish(data) {
  clearTimeout(timeout)
  worker?.terminate()
  $('busy').hidden = true
  if (data.error) {
    warn(data.error)
    show()
    return
  }
  result = data.result
  if (customized && colors.length) {
    const last = colors
    colors = result.layers.map((_, i) => last[Math.round(i * (last.length - 1) / Math.max(1, result.layers.length - 1))])
  } else {
    colors = imported ? spread(imported, result.layers.length) : result.layers.map(layer => layer.color)
    customized = Boolean(imported)
  }
  swatches()
}

function convert(delay = 0) {
  $('number').textContent = $('count').value + ' 色'
  select('detail', detail)
  if (!ready) return
  warn()
  const task = ++revision
  clearTimeout(debounce)
  clearTimeout(timeout)
  worker?.terminate()
  result = blob = null
  $('stats').textContent = ''
  $('colors').replaceChildren()
  $('layerCount').textContent = ''
  $('busy').hidden = false
  show()
  debounce = setTimeout(() => {
    const fail = () => {
      if (revision === task) finish({ error: '转换未完成，请切换到简约模式或缩小图片后重试。' })
    }
    try {
      const raster = document.createElement('canvas')
      const [w, h] = workingSize(canvas.width, canvas.height, detail)
      raster.width = w
      raster.height = h
      const ctx = raster.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(canvas, 0, 0, w, h)
      const pixels = ctx.getImageData(0, 0, w, h)
      worker = new Worker('./worker.js', { type: 'module' })
      worker.onmessage = event => {
        if (revision === task) finish(event.data)
      }
      worker.onerror = fail
      timeout = setTimeout(fail, 18000)
      worker.postMessage({ pixels, count: Number($('count').value), detail }, [pixels.data.buffer])
    } catch {
      fail()
    }
  }, delay)
}

async function open(file) {
  const request = ++fileRequest
  if (file && !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    warn('仅支持 PNG、JPG 和 WebP 图片。')
    return
  }
  if (file && file.size > 12 * 1024 * 1024) {
    warn('文件超过 12 MB，请缩小后再试。')
    return
  }
  const image = new Image()
  const url = file ? URL.createObjectURL(file) : './coast.svg'
  try {
    image.src = url
    await image.decode()
    if (request !== fileRequest) return
    const w = image.naturalWidth, h = image.naturalHeight
    if (!w || !h || w * h > 40000000) {
      warn('请使用小于 4000 万像素的图片。')
      return
    }
    // Keep a limited preview. The source file and its metadata never reach the export.
    const factor = Math.min(1, 1920 / Math.max(w, h))
    canvas.width = Math.max(1, Math.round(w * factor))
    canvas.height = Math.max(1, Math.round(h * factor))
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    $('size').textContent = w + ' × ' + h + ' px'
    $('filename').textContent = file ? file.name : '海角灯塔'
    ready = true
    customized = false
    mode = 'split'
    convert()
  } catch {
    if (request === fileRequest) warn('图片无法读取，请检查文件后重新选择。')
  } finally {
    if (file) URL.revokeObjectURL(url)
    if (!ready && request === fileRequest) $('busy').hidden = true
  }
}

// Keep the same canvas, range value and focus when expanding the comparison.
const expand = $('expand')
function fitPreview(full) {
  $('preview').classList.toggle('expanded', full)
  const label = full ? '退出放大预览' : '放大预览'
  expand.setAttribute('aria-pressed', String(full))
  expand.setAttribute('aria-label', label)
  expand.title = label
  expand.querySelector('use').setAttribute('href', '../assets/design-icons.svg#' + (full ? 'shrink' : 'expand'))
  for (const node of document.querySelectorAll('header, .intro, aside, footer')) node.inert = full
  if (!full) expand.focus()
}
expand.onclick = () => fitPreview(!$('preview').classList.contains('expanded'))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('preview').classList.contains('expanded')) fitPreview(false)
})

$('view').onclick = event => {
  const choice = event.target.dataset.mode
  if (choice) { mode = choice; show() }
}
$('split').oninput = () => {
  stage.style.setProperty('--pos', $('split').value + '%')
  stage.querySelector('.left').hidden = $('split').value < 18
  stage.querySelector('.right').hidden = $('split').value > 82
}
$('detail').onclick = event => {
  const choice = event.target.dataset.mode
  if (choice && detail !== choice) { detail = choice; convert() }
}
$('count').oninput = () => convert(160)
$('upload').onclick = () => $('file').click()
$('file').onchange = () => {
  if ($('file').files.length) open($('file').files[0])
  $('file').value = ''
}
$('demo').onclick = () => open()
document.addEventListener('dragover', event => {
  event.preventDefault()
  $('preview').classList.add('drag')
})
document.addEventListener('dragleave', event => {
  if (!event.relatedTarget) $('preview').classList.remove('drag')
})
document.addEventListener('drop', event => {
  event.preventDefault()
  $('preview').classList.remove('drag')
  if (event.dataTransfer.files.length) open(event.dataTransfer.files[0])
})
function clearPalette() {
  imported = null
  customized = false
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
}
$('restore').onclick = () => {
  clearPalette()
  colors = result.layers.map(layer => layer.color)
  swatches()
}
$('reset').onclick = () => {
  clearPalette()
  detail = 'balanced'
  mode = 'split'
  $('split').value = 47
  $('split').oninput()
  $('count').value = 8
  convert()
}
$('download').onclick = () => {
  if (blob) download(blob, 'zj57-trace.svg')
}

if (imported) $('count').value = 5
show()
open()
