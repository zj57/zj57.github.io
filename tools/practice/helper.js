'use strict'
const block = (tag, cls, text = '') => {
  const n = make(tag, text)
  if (cls) n.className = cls
  return n
}
function action(label, click, cls = 'link') {
  const b = block('button', cls, label)
  b.type = 'button'
  b.onclick = click
  return b
}
function report(name, render) {
  const run = (fn) => {
    const content = render()
    if (content) fn(content)
  }
  el('copy').onclick = () => run(copyText)
  el('export').onclick = () => run((s) => download(name + '.md', s + '\n'))
}
function importLines(max, update) {
  textImport((text) => {
    if (text.length > el('raw').maxLength || text.split('\n').filter((v) => v.trim()).length > max)
      return notify('文本超出本页长度或行数限制，请分批导入。')
    if (el('raw').value.trim() && !confirm('用导入的文本替换当前内容？')) return
    el('raw').value = text
    update()
  })
}
function reveal() {
  if (matchMedia('(max-width: 800px)').matches) el('output').scrollIntoView({ block: 'start' })
}
const seq = (i) => String(i + 1).padStart(2, '0')
