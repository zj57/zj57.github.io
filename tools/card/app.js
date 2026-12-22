const canvas=el('cardArt'), ctx=canvas.getContext('2d');
const sample=['先看见，再决定','用户说想要一键换背景。再问一句才知道，最花时间的是检查瓶身上的字有没有变。','产品观察　/　01'];
const palettes=[
  ['#ffe6b6','#272522','#e95524','#f7a25e','#9c422d'],
  ['#172842','#edf0e2','#ffb54f','#658cc2','#345282'],
  ['#daeadc','#10362e','#f4895a','#81ad90','#377466']
];
const fields=['title','body','signature'];
const value=id=>el(id).value.trim();
const sans='"PingFang SC","Microsoft YaHei",sans-serif';
function lines(text,width){
  const rows=[];
  for(const part of text.split('\n')){
    let row='';
    for(const symbol of characters(part)){
      if(row&&ctx.measureText(row+symbol).width>width){
        rows.push(row);row='';
      }
      row+=symbol;
    }
    rows.push(row);
  }
  return rows;
}
function paint(){
  const [bg,ink,sun,mist,hill]=palettes[el('palette').selectedIndex];
  const height = Number(el('size').value);
  if (canvas.height !== height) canvas.height = height;
  canvas.style.setProperty('--aspect', 1080 / height);
  const square = height === 1080;
  const tall = height === 1920;
  const margin = square ? 60 : 80;
  const textBottom = square ? 625 : tall ? 1230 : 805;
  el('dimensions').textContent = 'PNG　·　1080 × ' + height + ' px';
  let overflow = false;
  const [title, body, signature] = fields.map(id => {
    const limit = cardLimits[id];
    const result = cardText(value(id), limit);
    el(id + 'Count').textContent = result.overflow
      ? '超过 ' + limit + ' 字' : result.count + ' / ' + limit;
    el(id).setAttribute('aria-invalid', String(result.overflow));
    overflow ||= result.overflow;
    return result.preview;
  });
  const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
  rect(0,0,1080,height,bg);
  // Anchor the illustration to the bottom edge. Keep pixels square in every format.
  ctx.save();
  ctx.translate(0, height - 1440);
  if (square) {
    ctx.translate(0, 360);
    ctx.scale(1, 0.75);
  }
  ctx.fillStyle=sun;ctx.beginPath();ctx.ellipse(765,995,square?130.5:174,174,0,0,Math.PI*2);ctx.fill();
  function ridge(points,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,1420);
    for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    ctx.lineTo(1080,1420);ctx.closePath();ctx.fill();
  }
  ridge([0,988,95,934,220,1020,428,884,658,1054,831,978,1080,1106],mist);
  ridge([0,1080,150,1005,359,1127,486,1088,645,1160,907,1022,1080,980],hill);
  ridge([0,1125,275,1244,505,1142,695,1210,885,1148,1080,1108],ink);
  rect(0,1270,1080,170,ink);
  ctx.restore();
  rect(80,margin,920,3,ink);rect(80,margin,126,12,sun);
  ctx.fillStyle=ink;
  let y = square ? 110 : tall ? 200 : 149;
  ctx.textBaseline='top';
  let size = square ? 78 : tall ? 106 : 94, heading;
  do{
    ctx.font='bold '+size+'px "Songti SC","STSong",serif';
    heading=lines(title,920);
    if(heading.length<=2 || size<=50)break;
    size-=4;
  }while(true);
  if(title){
    for(const t of heading){ctx.fillText(t,80,y);y+=size*1.23}
    y += square ? 28 : tall ? 64 : 45;
  }
  let font = square ? 42 : tall ? 54 : 46, rows;
  do{
    ctx.font=font+'px '+sans;
    rows=body ? lines(body,914) : [];
    if(y+rows.length*font*1.55<=textBottom||font<=30)break;
    font-=2;
  }while(true);
  const crowded=y+rows.length*font*1.55>textBottom;
  for(const row of rows){
    if(y+font>textBottom)break;
    ctx.fillText(row,82,y);y+=font*1.55;
  }
  ctx.fillStyle=bg;ctx.font='32px '+sans;
  ctx.fillText(signature,80,height-(square?94:120),900);
  el('copyImage').disabled=el('png').disabled=overflow||crowded||(!title&&!body);
  el('tip').textContent = overflow ? '已保留完整输入，预览只显示限额内的文字。请精简后下载。'
    : crowded ? '换行过多，请合并段落后再下载。'
    : !title && !body ? '先填写标题或正文。' : '预览和下载使用相同的字体与排版。';
  canvas.setAttribute('aria-label',['卡片预览',title,body,signature].join('　'));
}
function load(values){
  fields.forEach((key,i) => el(key).value = values[i] || '');
  el('palette').selectedIndex=0;
  paint();
}
el('sample').onclick=()=>{if(!fields.some(value)||confirmReplace())load(sample)};
el('reset').onclick=()=>{if(confirm('清空卡片内容？'))load([])};
function pngBlob() {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error('无法导出图片'));
  }, 'image/png'));
}
el('png').onclick = async () => {
  const filename = '概念卡片-1080x' + canvas.height + '.png';
  try { download(filename, await pngBlob()); }
  catch { notify('导出失败，请重试。'); }
};
if (navigator.clipboard?.write && window.ClipboardItem) {
  el('copyImage').hidden = false;
  el('copyImage').onclick = async () => {
    try {
      const item = new ClipboardItem({'image/png': pngBlob()});
      await navigator.clipboard.write([item]);
      notify('图片已复制，可以直接粘贴。');
    } catch {
      notify('无法复制图片，请使用「下载 PNG」。');
    }
  };
}
document.querySelector('.panel').oninput=paint;
const received=receive('card');
if(received){
  try{const page=JSON.parse(received);load([page.title,page.body])}catch{load([]);notify('无法读取，请手动粘贴。')}
}else load(sample);
