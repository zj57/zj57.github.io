const example = '# 造景 · 商品图\n换一张背景，商品还能保持原样吗？\n\n## 用户的顾虑\n“改完背景，瓶子上的字也变了。”\n\n## 提案\n先确认主体，再选择背景。\n生成后提供原图对比。\n\n## 如何验证\n同一只瓶子，十个不同场景。\n逐张核对瓶身颜色和标签。';
const editor=el('script'), talk=el('talk'), printable=make('div','');
printable.id='printPages';
document.body.append(talk,printable);
let pages=[], index=0;
function parse(text) {
  const result = [];
  let offset = 0, fence = '';
  for (const line of text.split('\n')) {
    // Hashes in Markdown code fences belong to the example, not a new slide.
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    const heading = !fence && line.match(/^#{1,2}[ \t]+(\S.*)$/);
    if (heading || (!result.length && line.trim())) {
      result.push({title: (heading ? heading[1] : line).trim(), lines: [], start: offset});
    } else if (result.length) result.at(-1).lines.push(line);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1].startsWith(fence) && !marker[2].trim()) fence = '';
    }
    offset += line.length + 1;
  }
  return result.map(({title, lines, start}) => ({title, start, body: lines.join('\n').trim()}));
}
function populate(node,page) {
  node.replaceChildren(make('h2',page.title),make('p',page.body));
}
function show(n) {
  index=Math.max(0,Math.min(n,pages.length-1));
  const label='SLIDE　/　'+(pages.length?index+1:0)+'　/　'+pages.length;
  el('counter').textContent=el('count').textContent=label;
  const current=pages[index]||{title:'等待输入',body:''};
  populate(el('preview'),current);
  populate(el('slide'),current);
  el('slide').scrollTop=el('preview').scrollTop=0;
  el('jump').selectedIndex=index;
  el('bar').style.width=(pages.length?(index+1)*100/pages.length:0)+'%';
  el('prevSlide').disabled=el('back').disabled=!index;
  el('nextSlide').disabled=el('next').disabled=index+1>=pages.length;
  el('editPage').disabled=el('save').disabled=el('card').disabled=el('play').disabled=el('print').disabled=!pages.length;
}
function edit(followCaret = false) {
  const next = parse(editor.value);
  if (next.length !== pages.length || next.some((p,i) => p.title !== pages[i].title)) {
    const options = document.createDocumentFragment();
    next.forEach((page, i) => options.append(new Option((i+1) + ' · ' + page.title, i)));
    el('jump').replaceChildren(options);
    el('jump').hidden = next.length < 2;
  }
  pages = next;
  show(followCaret ? pageAtCursor() : index);
}
function pageAtCursor() {
  return Math.max(0, pages.findLastIndex(page => page.start <= editor.selectionStart));
}
function followCursor() {
  const n = pageAtCursor();
  if (index !== n) show(n);
}
el('editPage').onclick = () => {
  const pos = pages[index].start;
  editor.focus();
  editor.setSelectionRange(pos, pos);
  editor.scrollIntoView({block: 'center'});
};
editor.onclick = editor.onkeyup = followCursor;
el('jump').onchange=()=>show(el('jump').selectedIndex);
function load(text) {index=0;editor.value=text;edit()}
editor.oninput = () => edit(true);
el('sample').onclick=()=>{if(!editor.value || confirmReplace())load(example)};
el('reset').onclick=()=>{if(confirm('清空当前演示稿？'))load('')};
el('save').onclick=()=>download('提案放映.md',editor.value);
textImport(text => {
  if (!editor.value || confirm('用文件内容替换当前演示稿？')) load(text);
});
el('back').onclick=el('prevSlide').onclick=()=>show(index-1);
el('next').onclick=el('nextSlide').onclick=()=>show(index+1);
let timer, swipe;
function present(active){
  clearInterval(timer);
  swipe = null;
  if (active) {
    const started = performance.now();
    el('elapsed').textContent = '00:00';
    timer = setInterval(() => {
      const seconds = Math.floor((performance.now() - started) / 1000);
      el('elapsed').textContent = [Math.floor(seconds / 60), seconds % 60]
        .map(n => String(n).padStart(2, '0')).join(':');
    }, 1000);
  }
  talk.hidden=!active;
  document.querySelectorAll('header,main,footer').forEach(node=>node.inert=active);
  document.body.style.overflow=active?'hidden':'';
  (active?el('quit'):el('play')).focus({preventScroll:true});
}
el('play').onclick=()=>present(true);
el('quit').onclick=()=>present(false);
const stage = el('slide');
stage.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch' || !event.isPrimary) {
    swipe = null;
    return;
  }
  swipe = {x: event.clientX, y: event.clientY, id: event.pointerId};
  stage.setPointerCapture(event.pointerId);
});
stage.addEventListener('pointercancel', () => {swipe = null});
stage.addEventListener('pointerup', event => {
  if (!swipe || event.pointerId !== swipe.id) return;
  const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y;
  swipe = null;
  if (Math.abs(dx) >= 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
    show(index + (dx < 0 ? 1 : -1));
  }
});
document.addEventListener('keydown',e=>{
  if(talk.hidden || e.metaKey || e.ctrlKey || e.altKey)return;
  if (e.key==='Escape') return present(false);
  const destinations = new Map([
    ['ArrowLeft', index-1], ['ArrowRight', index+1], ['Home', 0], ['End', pages.length-1],
    ['PageUp', index-1], ['PageDown', index+1]
  ]);
  if (destinations.has(e.key)) {
    e.preventDefault();
    show(destinations.get(e.key));
  }
});
window.onbeforeprint=()=>{
  printable.replaceChildren();
  for (const page of pages) {
    const node=make('section','');
    populate(node,page);
    printable.append(node);
  }
};
window.onafterprint=()=>printable.replaceChildren();
el('print').onclick=()=>window.print();
el('card').onclick=()=>{
  const title = cardText(pages[index].title, cardLimits.title);
  const body = cardText(pages[index].body, cardLimits.body);
  if ((title.overflow || body.overflow) && !confirm('卡片最多放 24 字标题和 120 字正文。只带入前面的内容？')) return;
  handoff('card', JSON.stringify({title: title.preview, body: body.preview}));
};
load(receive('deck') || example);
