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
  const lines = source.value.split(/\n/).map(s => s.trim()).filter(Boolean);
  if (lines.length > 500 || map.size > 30) {
    notify('一次最多整理 500 条摘录和 30 个自定义分组。');
    return;
  }
  names = [...map.keys(), '待归类'];
  rows = lines.map(text => {
    const lower = text.toLowerCase();
    const group = names.find(n => map.get(n)?.some(term => lower.includes(term)));
    return {text, group: group || '待归类'};
  });
  dirty = false;
  render();
}

const filter = el('filter');
const buckets = new Map();

function updateGroups() {
  let visible = 0;
  for (const [name, {section, count, option}] of buckets) {
    const size = section.childElementCount - 1; // Exclude the heading.
    count.textContent = size + ' 条';
    option.textContent = name + '（' + size + '）';
    section.hidden = !size || (filter.value !== '' && filter.value !== name);
    if (!section.hidden) visible += size;
  }
  el('emptyGroup').hidden = visible > 0;
  el('summary').textContent = filter.value
    ? '当前显示 ' + visible + ' 条。导出和带入简报均包含全部 ' + rows.length + ' 条。'
    : '按原话条数计数。同一人说两句也会算两条。';
}

function render() {
  const target = el('groups');
  target.replaceChildren();
  buckets.clear();
  const inactive = dirty || !rows.length;
  el('tally').textContent = dirty ? '分组结果' : '分组结果 · ' + rows.length + ' 条';
  el('send').disabled = el('save').disabled = el('filterRow').hidden = inactive;
  el('emptyGroup').hidden = true;
  if (inactive) {
    target.textContent = dirty ? '内容已修改，点击重新整理以更新分组。' : '粘贴原话后，点击重新整理。';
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

  rows.forEach((row, index) => {
    const item = make('div', '');
    item.className = 'quote';
    item.dataset.order = index;
    const select = menu.cloneNode(true);
    select.value = row.group;
    select.setAttribute('aria-label', '调整分组 ' + row.text.slice(0, 18));
    select.onchange = () => {
      const neighbor = item.nextElementSibling || item.previousElementSibling;
      const nextFocus = neighbor?.querySelector('select') || filter;
      row.group = select.value;
      const dest = buckets.get(row.group).section;
      // Move only this quote, keeping the transcript order used by export.
      const before = [...dest.children].find(node => Number(node.dataset.order) > index);
      dest.insertBefore(item, before || null);
      updateGroups();
      (dest.hidden ? nextFocus : select).focus({preventScroll: true});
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
