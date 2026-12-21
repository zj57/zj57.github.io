const source = el('source'), rules = el('rules');
const starter = '一致性：颜色，标签，瓶身，变形\n效率：等待，太慢，批量，时间\n交付：下载，尺寸，导出，分辨率';
const sample = '换了背景，瓶身颜色也变了。\n能不能一次批量出四种角度？\n商品的标签最好别动。\n下载的时候我想自己选尺寸。\n生成一张图等待太久。\n希望能直接对比前后两张。';
let rows = [], names = [], dirty = false;
function analyze() {
  const map = new Map();
  for (const line of rules.value.split(/\n/)) {
    if (!line.trim()) continue;
    const pos = line.search(/[:：]/);
    const name = line.slice(0, pos).trim();
    const terms = line.slice(pos + 1).toLowerCase().split(/[，,、]/).map(t => t.trim()).filter(Boolean);
    if (pos < 1 || !name || !terms.length || name === '待归类' || map.has(name)) {
      notify('请检查分组格式、重名或空关键词。');
      return;
    }
    map.set(name, terms);
  }
  names = [...map.keys(),'待归类'];
  const lines = source.value.split(/\n/).map(s=>s.trim()).filter(Boolean);
  if (lines.length > 500 || names.length > 31) {notify('一次最多整理 500 条摘录和 30 个自定义分组。');return;}
  rows = lines.map(text => ({
    text, group: names.find(n=>map.get(n)?.some(term => text.toLowerCase().includes(term))) || '待归类'
  }));
  dirty = false;
  render();
}
function render() {
  const target = el('groups');
  target.replaceChildren();
  el('tally').textContent = '分组结果 · ' + rows.length + ' 条';
  el('summary').textContent = dirty ? '内容已修改，请重新整理。' : '按原话条数计数。同一人说两句也会算两条。';
  el('send').disabled = el('save').disabled = dirty || !rows.length;
  if (dirty || !rows.length) { target.textContent = dirty ? '点击重新整理以更新分组。' : '粘贴原话后，点击重新整理。'; return; }
  for (const name of names) {
    const list = rows.filter(r => r.group === name);
    if (!list.length) continue;
    const bucket = make('section', '');
    bucket.className = 'bucket';
    const label = make('h3', name);
    label.append(make('small',list.length + ' 条'));
    bucket.append(label);
    for (const row of list) {
      const item = make('div','');
      item.className='quote';
      const select=make('select','');
      select.setAttribute('aria-label','调整分组 '+row.text.slice(0,18));
      names.forEach(n => select.add(new Option(n, n, false, row.group===n)));
      select.onchange = () => {row.group=select.value;render()};
      item.append(make('p',row.text),select);
      bucket.append(item);
    }
    target.append(bucket);
  }
}
function output() {
  return names.map(n=>{
    const list=rows.filter(r=>r.group===n);
    return list.length ? n+'（'+list.length+' 条）\n'+list.map(r=>'· '+r.text).join('\n') : '';
  }).filter(Boolean).join('\n\n');
}
function fill(text) {source.value=text;rules.value=starter;analyze()}
el('sample').onclick=()=>{if(!source.value || confirmReplace())fill(sample)};
el('reset').onclick=()=>{if(confirm('清空摘录并恢复默认分组？'))fill('')};
source.oninput=rules.oninput=()=>{dirty=true;render()};
el('sort').onclick=analyze;
el('send').onclick=()=>handoff('brief',output());
el('save').onclick=()=>download('访谈摘录.md','# 访谈摘录\n\n'+output());
fill(sample);
