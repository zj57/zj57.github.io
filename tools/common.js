'use strict';
const el = id => document.getElementById(id);
const make = (tag, text) => {
  const x = document.createElement(tag);
  x.textContent = text;
  return x;
};
let pending;
function notify(message) {
  el('notice').textContent = message;
  clearTimeout(pending);
  pending = setTimeout(() => el('notice').textContent = '', 4400);
}
function download(filename, body) {
  const link = make('a', '');
  link.href = URL.createObjectURL(body instanceof Blob ? body : new Blob([body], {type:'text/plain;charset=utf-8'}));
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
async function copyText(content) {
  try {
    await navigator.clipboard.writeText(content);
    notify('已复制');
  } catch {
    // Never leave a second copy of the brief on the page or in the print layout.
    const dialog = make('dialog', '');
    const box = make('textarea', content);
    box.readOnly = true;
    box.rows = 8;
    box.setAttribute('aria-label', '待复制的简报');
    const close = make('button', '关闭');
    close.className = 'btn';
    close.onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    dialog.append(make('p', '请手动复制下方文字'), box, close);
    document.body.append(dialog);
    dialog.showModal();
    box.select();
  }
}
// Temporary handoff stays in the same tab. Never put the brief into URLs.
function handoff(target, content) {
  try {
    sessionStorage.setItem('zj57.pass.' + target, content);
    location.assign('../'+target+'/index.html#receive');
  } catch {
    if (target === 'card') {
      const {title, body} = JSON.parse(content);
      content = '# ' + title + '\n\n' + body;
    }
    download({brief:'访谈摘录.md',deck:'一页需求.md',card:'卡片文案.md'}[target], content);
    notify('浏览器限制了临时存储，已改为下载文本。');
  }
}
function receive(key) {
  if (location.hash !== '#receive') return '';
  try {
    const name = 'zj57.pass.' + key;
    const content = sessionStorage.getItem(name) || '';
    sessionStorage.removeItem(name);
    if (location.protocol !== 'file:') history.replaceState(null, '', location.pathname + location.search);
    if (!content) notify('暂未收到内容，请回到上一页复制或下载。');
    return content;
  } catch {
    notify('临时存储不可用，请手动粘贴。');
    return '';
  }
}
function confirmReplace() {
  return confirm('载入示例会替换本页输入，确定继续？');
}

// Use the same character boundaries in the slide handoff and the card preview.
const cardLimits = {title: 24, body: 120, signature: 24};
const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('zh', {granularity: 'grapheme'}) : null;
function* characters(text) {
  if (!segmenter) {
    yield* text;
    return;
  }
  for (const part of segmenter.segment(text)) yield part.segment;
}
function cardText(text, limit) {
  let count = 0, preview = '';
  for (const ch of characters(text)) {
    if (count === limit) break;
    preview += ch;
    count++;
  }
  return {preview, count, overflow: preview.length < text.length};
}

// Only read files explicitly selected in this tab. Validate content before replacing an edit.
function textImport(onText) {
  el('pick').onclick = () => el('file').click();
  el('file').onchange = async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 1048576 || !/\.(txt|md)$/i.test(file.name)) {
      notify('请选择 1 MB 内的 .md 或 .txt 文件。');
      return;
    }
    try {
      const text = new TextDecoder('utf-8', {fatal:true}).decode(await file.arrayBuffer());
      if (!text.trim()) return notify('文件为空，已保留当前内容。');
      onText(text.replace(/\r\n?/g, '\n'));
    } catch {
      notify('无法读取文件，请检查是否为 UTF-8 文本。');
    }
  };
}
