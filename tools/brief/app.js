const fields=['name','decision','quotes','change','limit','proof'];
const labels=['项目','要做的决定','用户原话','改动','暂不做','怎样验证'];
const example=['造景 · 换背景','换背景时，先让用户确认商品主体。','“换了背景，瓶身颜色也变了。”\n“商品的标签最好别动。”','上传后展示一张主体预览。确认标签、颜色和外轮廓，再选择场景。','先做单个商品。组合套装和遮挡修复留到下一轮。','用同一只瓶子测试 10 个场景。让评审逐张对照原图，记录标签和瓶身颜色的偏差。'];
const key='zj57.brief.v1';
function read() {return fields.map(k=>el(k).value.trim())}
const privacy = el('private');
function visibleFields(data) {
  return data.map((value, i) => ({
    id: fields[i], heading: labels[i], value, display: value || (i ? '待讨论' : '未命名简报')
  })).filter(item => item.id !== 'quotes' || !privacy.checked);
}
function serialize() {
  return visibleFields(read()).map(({id, heading, display}) =>
    id === 'name' ? '# ' + display : '## ' + heading + '\n' + display
  ).join('\n\n');
}
function paint() {
  const data = read();
  const output = visibleFields(data);
  const memo = el('memo');
  memo.replaceChildren();
  for (const field of output) {
    if (field.id !== 'name') memo.append(make('h3', field.heading));
    memo.append(make(field.id === 'name' ? 'h2' : 'p', field.display));
  }
  el('status').textContent = 'BRIEF　/　已填写 ' + data.filter(Boolean).length + ' 项，共 6 项';
  el('sharing').textContent = privacy.checked
    ? '预览、复制、下载、打印和放映均省略「用户原话」。编辑区和本机草稿仍保留原文，请检查其他字段。'
    : '分享内容包含「用户原话」。需要省略该栏时，请勾选上方选项。';
  for (const action of ['save','pitch','copy','print']) {
    el(action).disabled = !output.some(field => field.value);
  }
}
function persist(cleared = false) {
  try {
    // An empty array remembers the user's choice to start with a blank form.
    const draft = cleared ? [] : fields.map(k => el(k).value);
    localStorage.setItem(key, JSON.stringify(privacy.checked && !cleared ? {draft, hideQuotes:true} : draft));
    el('persist').textContent = cleared
      ? '已清空。输入后会自动保存新草稿。'
      : '草稿已保存在本机。清空会同时清除本机草稿。';
  } catch {
    el('persist').textContent = cleared
      ? '本页已清空，但无法清除浏览器里原有的草稿。'
      : '本机保存失败，离开前请下载简报。';
  }
}
function load(data) {
  el('undo').hidden = true;
  fields.forEach((k,i) => el(k).value = data[i] || '');
  paint();
}
let saved;
try {
  const stored = JSON.parse(localStorage.getItem(key));
  // Previously saved briefs were arrays of six strings.
  const draft = Array.isArray(stored) ? stored : stored?.draft;
  if (Array.isArray(draft) && draft.every(v => typeof v === 'string')) {
    saved = draft;
    privacy.checked = stored.hideQuotes === true;
  }
} catch {
  el('persist').textContent = '无法读取本机草稿，离开前请下载简报。';
}
const received = receive('brief');
load(saved || (received ? [] : example));
if (received) {
  const quotes = el('quotes');
  const previous = quotes.value;
  const boundary = '\n\n';
  if ((boundary + previous.trim() + boundary).includes(boundary + received + boundary)) {
    notify('这批访谈已在简报中，已跳过重复带入。');
  } else {
    quotes.value = [previous, received].filter(Boolean).join(boundary);
    paint();
    persist();
    notify('访谈摘录已加入用户原话。');
    el('undo').hidden = false;
    el('undo').onclick = () => {
      quotes.value = previous;
      el('undo').hidden = true;
      paint();
      persist();
      notify('已撤销本次带入，保留其他改动。');
    };
  }
}
el('quotes').oninput = () => el('undo').hidden = true;
el('form').oninput = event => {
  if (!fields.includes(event.target.id)) return;
  paint();
  persist();
};
privacy.onchange = () => {paint(); persist()};
el('print').onclick = () => window.print();
el('sample').onclick=()=>{if(!read().some(Boolean)||confirmReplace()){load(example);persist()}};
el('reset').onclick=()=>{
  if(confirm('清空简报和本机草稿？')){
    privacy.checked = false;
    load([]);persist(true);
  }
};
el('save').onclick=()=>download('一页需求.md',serialize());
el('copy').onclick=()=>copyText(serialize());
el('pitch').onclick=()=>handoff('deck',serialize());

// Only accept the section order produced by this tool, including the shareable version.
function parseBrief(text) {
  const blocks = text.trim().split(/^## (要做的决定|用户原话|改动|暂不做|怎样验证)[ \t]*$/m);
  const title = blocks.shift().trim().match(/^# (.+)$/);
  if (!title) return null;
  const values = [title[1] === '未命名简报' ? '' : title[1]];
  let hidden = false;
  for (let i = 1; i < labels.length; i++) {
    if (fields[i] === 'quotes' && blocks[0] === labels[i+1]) {
      hidden = true;
      values.push('');
      continue;
    }
    if (blocks.shift() !== labels[i] || !blocks.length) return null;
    const value = blocks.shift().trim();
    values.push(value === '待讨论' ? '' : value);
  }
  return blocks.length ? null : {values, hidden};
}
textImport(text => {
  const parsed = parseBrief(text);
  if (!parsed) return notify('没有识别出简报结构，请选择本工具导出的 Markdown 文件。');
  const note = parsed.hidden ? '文件没有原话栏，导入后该栏会清空。' : '';
  if (read().some(Boolean) && !confirm(note + '用这份简报替换当前输入和本机草稿？')) return;
  privacy.checked = parsed.hidden || privacy.checked;
  load(parsed.values);
  persist();
  notify('已导入简报。');
});
