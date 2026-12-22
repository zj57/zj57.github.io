const source = el('source'), rules = el('rules');
const starter = '一致性：颜色，标签，瓶身，变形\n效率：等待，太慢，批量，时间\n交付：下载，尺寸，导出，分辨率';
const sample = '换了背景，瓶身颜色也变了。\n能不能一次批量出四种角度？\n商品的标签最好别动。\n下载的时候我想自己选尺寸。\n生成一张图等待太久。\n希望能直接对比前后两张。';
let rows = [], names = [], dirty = false;
function analyze(keepEdits = true, imported = null) {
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
  const lines = (imported ?? source.value).split(/\n/).map(s => s.trim()).filter(Boolean);
  if (lines.length > 500 || map.size > 30) {
    notify('一次最多整理 500 条摘录和 30 个自定义分组。');
    return;
  }
  if (imported !== null) {
    if (source.value && !confirm('用文件替换原话并重新分组？当前分组规则会保留。')) return;
    source.value = imported;
  }
  // Match identical quotes by occurrence so moving one duplicate never changes all of them.
  const edits = new Map();
  if (keepEdits) {
    for (const row of rows) {
      if (!edits.has(row.text)) edits.set(row.text, []);
      edits.get(row.text).push(row.manual ? row.group : null);
    }
  }
  names = [...map.keys(), '待归类'];
  rows = lines.map(text => {
    const lower = text.toLowerCase();
    const automatic = names.find(n => map.get(n)?.some(term => lower.includes(term))) || '待归类';
    const previous = edits.get(text)?.shift();
    const manual = names.includes(previous);
    return {text, lower, automatic, manual, group: manual ? previous : automatic};
  });
  const group = keepEdits ? filter.value : '';
  if (!keepEdits) {
    el('search').value = '';
    el('onlyMatches').checked = false;
  }
  dirty = false;
  render(group);
}

const filter = el('filter');
const buckets = new Map();

let selected = [];
function updateGroups() {
  const term = el('search').value.trim().toLowerCase();
  const matches = [];
  const totals = new Map(names.map(name => [name, 0]));
  for (const row of rows) {
    const found = row.lower.includes(term);
    row.item.hidden = !found;
    if (found) {
      totals.set(row.group, totals.get(row.group) + 1);
      if (!filter.value || filter.value === row.group) matches.push(row);
    }
  }
  for (const [name, {section, count, option}] of buckets) {
    const size = totals.get(name);
    count.textContent = size + ' 条';
    option.textContent = name + '（' + size + '）';
    section.hidden = !size || (filter.value !== '' && filter.value !== name);
  }
  const total = [...totals.values()].reduce((a,b) => a+b, 0);
  filter.options[0].textContent = '全部分组（' + total + '）';
  selected = el('onlyMatches').checked ? matches : rows;
  el('emptyGroup').hidden = matches.length > 0;
  el('send').disabled = el('save').disabled = selected.length === 0;
  el('auto').disabled = !rows.some(r => r.manual);
  el('summary').textContent = '显示 ' + matches.length + ' / ' + rows.length + ' 条，带入或导出'
    + (el('onlyMatches').checked ? '当前匹配的 ' : '全部 ') + selected.length + ' 条。';
}
el('search').oninput = el('onlyMatches').onchange = updateGroups;

function render(group = '') {
  const target = el('groups');
  target.replaceChildren();
  buckets.clear();
  const inactive = dirty || !rows.length;
  el('tally').textContent = dirty ? '分组结果' : '分组结果 · ' + rows.length + ' 条';
  el('send').disabled = el('save').disabled = el('filterRow').hidden = inactive;
  el('emptyGroup').hidden = true;
  if (inactive) {
    selected = [];
    target.textContent = dirty ? '内容已修改，点击重新整理以更新分组。' : '粘贴原话后，点击重新整理。';
    el('auto').disabled = true;
    el('summary').textContent = '';
    return;
  }

  filter.replaceChildren(new Option('全部分组（' + rows.length + '）', ''));
  const menu = make('select', '');
  for (const name of names) {
    const section = make('section', '');
    section.className = 'bucket';
    const label = make('h3', name);
    const count = make('small', '');
    label.append(count);
    section.append(label);
    const option = new Option(name, name);
    filter.add(option);
    menu.add(new Option(name, name));
    buckets.set(name, {section, count, option});
  }
  if (buckets.has(group)) filter.value = group;
  else if (group) notify('原分组已移除，已显示全部分组。请检查导出范围。');

  rows.forEach((row, index) => {
    const item = make('div', '');
    item.className = 'quote';
    row.item = item;
    item.dataset.order = index;
    const select = menu.cloneNode(true);
    select.value = row.group;
    select.setAttribute('aria-label', '调整分组 ' + row.text.slice(0, 18));
    select.onchange = () => {
      row.group = select.value;
      row.manual = row.group !== row.automatic;
      const dest = buckets.get(row.group).section;
      // Move only this quote, keeping the transcript order used by export.
      const before = [...dest.children].find(node => Number(node.dataset.order) > index);
      dest.insertBefore(item, before || null);
      updateGroups();
      (dest.hidden ? filter : select).focus({preventScroll: true});
    };
    item.append(make('p', row.text), select);
    buckets.get(row.group).section.append(item);
  });
  target.append(...[...buckets.values()].map(group => group.section));
  updateGroups();
}
filter.onchange = updateGroups;

function output() {
  return names.map(n=>{
    const list=selected.filter(r=>r.group===n);
    return list.length ? n+'（'+list.length+' 条）\n'+list.map(r=>'· '+r.text).join('\n') : '';
  }).filter(Boolean).join('\n\n');
}
function fill(text) {source.value=text;rules.value=starter;analyze(false)}
el('sample').onclick=()=>{if(!source.value || confirmReplace())fill(sample)};
el('reset').onclick=()=>{if(confirm('清空摘录并恢复默认分组？'))fill('')};
source.oninput = rules.oninput = () => {
  if (dirty) return;
  dirty = true;
  rows.forEach(row => delete row.item);
  render();
};
el('sort').onclick = () => analyze();
el('auto').onclick = () => {
  if (confirm('恢复自动分组会重置手动调整，保留原话和规则。继续吗？')) analyze(false);
};
textImport(text => analyze(false, text));
el('send').onclick=()=>handoff('brief',output());
el('save').onclick=()=>download('访谈摘录.md','# 访谈摘录\n\n'+output());
fill(sample);
