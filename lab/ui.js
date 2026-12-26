import { download } from '../assets/chroma.js'
export { download }
export const $ = id => document.getElementById(id)
export const percent = value => (value * 100).toFixed(1) + '%'

export function notice(text = '') {
  $('notice').textContent = text
  $('notice').hidden = !text
}
export function dataFile(name, save, load) {
  $('save').onclick = () => {
    const json = JSON.stringify(save())
    download(new Blob([json], {type: 'application/json'}), name + '.json')
  }
  $('load').onclick = () => $('file').click()
  $('file').onchange = async () => {
    const file = $('file').files[0]
    if (!file) return
    $('file').value = ''
    try {
      if (file.size > 1048576) throw Error()
      load(JSON.parse(await file.text()))
      notice('已载入 ' + file.name)
    } catch {
      notice('未载入。请选择本项目导出的 JSON 文件，大小不超过 1 MB。')
    }
  }
}
export function buttons(id, onSelect) {
  const group = $(id)
  group.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button) return
    for (const item of group.querySelectorAll('button')) item.setAttribute('aria-pressed', item === button)
    onSelect(button.dataset.value)
  })
}
export function item(tag, text, className) {
  const el = document.createElement(tag)
  el.textContent = text
  if (className) el.className = className
  return el
}
