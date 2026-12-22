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
    const box = make('textarea', content);
    document.body.append(box);
    box.select();
    const ok = document.execCommand('copy');
    if (ok) box.remove();
    notify(ok ? '已复制' : '请手动复制下方文字');
  }
}
// Temporary handoff stays in the same tab. Never put the brief into URLs.
function handoff(target, content) {
  try {
    sessionStorage.setItem('zj57.pass.' + target, content);
    location.assign('../'+target+'/index.html#receive');
  } catch {
    download('创作简报.md', content);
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
