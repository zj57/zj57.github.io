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
function persist() {
  try {
    localStorage.setItem(key,JSON.stringify(fields.map(k=>el(k).value)));
    el('persist').textContent='草稿已保存在本机。清空会同时清除本机草稿。';
  } catch {el('persist').textContent='本机存储不可用，离开前请下载简报。'}
}
function load(data) {fields.forEach((k,i)=>el(k).value=data[i] || '');paint()}
let saved;
try { saved=JSON.parse(localStorage.getItem(key)) } catch {}
load(Array.isArray(saved)?saved:example);
const received=receive('brief');
if(received){
  if(!saved || !read().some(Boolean))load([]);
  el('quotes').value=[el('quotes').value,received].filter(Boolean).join('\n\n');
  paint();persist();notify('访谈摘录已加入用户原话。');
}
el('form').oninput=()=>{paint();persist()};
el('sample').onclick=()=>{if(!read().some(Boolean)||confirmReplace()){load(example);persist()}};
el('reset').onclick=()=>{
  if(confirm('清空简报和本机草稿？')){
    load([]);persist();
    el('persist').textContent='已清空。输入后会自动保存新草稿。';
  }
};
el('save').onclick=()=>download('一页需求.md',serialize());
el('copy').onclick=()=>copyText(serialize());
el('pitch').onclick=()=>handoff('deck',serialize());
