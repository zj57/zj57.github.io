const example = '# 造景 · 商品图\n换一张背景，商品还能保持原样吗？\n\n## 用户的顾虑\n“改完背景，瓶子上的字也变了。”\n\n## 提案\n先确认主体，再选择背景。\n生成后提供原图对比。\n\n## 如何验证\n同一只瓶子，十个不同场景。\n逐张核对瓶身颜色和标签。';
const editor=el('script'), talk=el('talk'), printable=make('div','');
printable.id='printPages';
document.body.append(talk,printable);
let pages=[], index=0;
function parse(text) {
  const result=[];
  for (const line of text.split(/\r?\n/)) {
    const heading=line.match(/^#{1,2}\s+(.+)/);
    if (heading) result.push({title:heading[1].trim(),lines:[]});
    else if (!result.length && line.trim()) result.push({title:line.trim(),lines:[]});
    else if(result.length) result.at(-1).lines.push(line);
  }
  return result.map(item=>({title:item.title,body:item.lines.join('\n').trim()}));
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
  el('slide').scrollTop=0;
  el('bar').style.width=(pages.length?(index+1)*100/pages.length:0)+'%';
  el('prevSlide').disabled=el('back').disabled=!index;
  el('nextSlide').disabled=el('next').disabled=index+1>=pages.length;
  el('card').disabled=el('play').disabled=el('print').disabled=!pages.length;
}
function edit() {pages=parse(editor.value);show(index)}
function load(text) {index=0;editor.value=text;edit()}
editor.oninput=edit;
el('sample').onclick=()=>{if(!editor.value || confirmReplace())load(example)};
el('reset').onclick=()=>{if(confirm('清空当前演示稿？'))load('')};
el('pick').onclick=()=>el('file').click();
el('file').onchange=async e=>{
  const file=e.target.files[0];
  e.target.value='';
  if(!file)return;
  if(file.size>1048576 || !/\.(txt|md)$/i.test(file.name))return notify('请选择 1 MB 内的 .md 或 .txt 文件。');
  try {
    const text=await file.text();
    if(!editor.value || confirm('用文件内容替换当前演示稿？'))load(text);
  } catch {notify('读取失败，请粘贴演示稿。')}
};
el('back').onclick=el('prevSlide').onclick=()=>show(index-1);
el('next').onclick=el('nextSlide').onclick=()=>show(index+1);
function present(active){
  talk.hidden=!active;
  document.querySelectorAll('header,main,footer').forEach(node=>node.inert=active);
  document.body.style.overflow=active?'hidden':'';
  (active?el('quit'):el('play')).focus({preventScroll:true});
}
el('play').onclick=()=>present(true);
el('quit').onclick=()=>present(false);
document.addEventListener('keydown',e=>{
  if(talk.hidden)return;
  if (e.key==='Escape') present(false);
  else if (e.key==='ArrowLeft'||e.key==='ArrowRight') {e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1))}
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
  const {title,body}=pages[index];
  if((title.length>24||body.length>120)&&!confirm('卡片最多放 24 字标题和 120 字正文。只带入前面的内容？'))return;
  handoff('card',JSON.stringify({title,body}));
};
load(receive('deck') || example);
