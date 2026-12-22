const fields=['name','decision','quotes','change','limit','proof'];
const labels=['项目','要做的决定','用户原话','改动','暂不做','怎样验证'];
const example=['造景 · 换背景','换背景时，先让用户确认商品主体。','“换了背景，瓶身颜色也变了。”\n“商品的标签最好别动。”','上传后展示一张主体预览。确认标签、颜色和外轮廓，再选择场景。','先做单个商品。组合套装和遮挡修复留到下一轮。','用同一只瓶子测试 10 个场景。让评审逐张对照原图，记录标签和瓶身颜色的偏差。'];
const key='zj57.brief.v1';
function read() {return fields.map(k=>el(k).value.trim())}
function serialize() {
  return read().map((v,i)=>i ? '## '+labels[i]+'\n'+(v||'待讨论') : '# '+(v||'未命名简报')).join('\n\n');
}
function paint() {
  const data=read();
  el('memo').replaceChildren();
  data.forEach((v,i)=>{
    if (i) el('memo').append(make('h3',labels[i]));
    el('memo').append(make(i?'p':'h2',v || (i?'待讨论':'未命名简报')));
  });
  el('status').textContent = 'BRIEF　/　已填写 '+data.filter(Boolean).length+' 项，共 6 项';
  el('save').disabled=el('pitch').disabled=el('copy').disabled=!data.some(Boolean);
}
function persist(cleared = false) {
  try {
    // An empty array remembers the user's choice to start with a blank form.
    const draft = cleared ? [] : fields.map(k => el(k).value);
    localStorage.setItem(key, JSON.stringify(draft));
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
  const draft = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(draft) && draft.every(v => typeof v === 'string')) saved = draft;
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
el('form').oninput=()=>{paint();persist()};
el('sample').onclick=()=>{if(!read().some(Boolean)||confirmReplace()){load(example);persist()}};
el('reset').onclick=()=>{
  if(confirm('清空简报和本机草稿？')){
    load([]);persist(true);
  }
};
el('save').onclick=()=>download('一页需求.md',serialize());
el('copy').onclick=()=>copyText(serialize());
el('pitch').onclick=()=>handoff('deck',serialize());
