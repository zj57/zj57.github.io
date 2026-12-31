// 故事工坊纯逻辑，提供原创样稿、分章结构与 Markdown 导出，不调用任何在线生成服务。
export const ORIGINAL_URL = 'https://zj57.github.io/zaojing-product-agent/novel-agent/';

export const POV_OPTIONS = [
  { id: 'first', label: '第一人称 · 我' },
  { id: 'third', label: '第三人称限知 · 她' },
  { id: 'omniscient', label: '第三人称全知' }
];

export const INSPIRATION_SAMPLES = [
  {
    id: 'letter',
    title: '退潮后的来信',
    text: '海港小城每逢退潮，防波堤缝隙里会出现一封没有寄件人的信，信封上只写着收信人的旧门牌号。'
  },
  {
    id: 'lighthouse',
    title: '失语的灯塔',
    text: '灯塔看守人离世后，塔顶的灯仍按旧时刻表亮起，像有人替他把最后一班值完。'
  },
  {
    id: 'map',
    title: '折痕里的坐标',
    text: '一张旧航海图折了四折，每道折痕内侧都写着一个不同的年份，最里面那道写着明天。'
  }
];

export const CHAPTER_SEEDS = [
  {
    id: 'ch1',
    title: '第一章 潮声里的空屋',
    summary: '主角回到港城，在旧屋邮箱里发现一封潮气未干的信。',
    content:
      '轮船靠岸时，雾还没散。我把行李寄存在码头，沿着防波堤往旧屋走。潮水刚退，石阶上留着一层发亮的盐霜，踩上去有细碎的响声。\n\n旧屋的门锁已经锈住，我绕到后院，却看见邮箱里露出一角牛皮纸。信封没有邮票，也没有寄件人，正面只写着外婆留下的门牌号，墨迹被潮气晕开了一点。\n\n我拆开信，里面只有一张手绘的潮汐表。最下面一行用铅笔写着，退潮前半小时，到灯塔下面等我。'
  },
  {
    id: 'ch2',
    title: '第二章 灯塔看守人的账本',
    summary: '灯塔里的账本记下每次潮汐与来信的日期，最后一行停在三年前。',
    content:
      '灯塔的门没有锁，铁把手一推就发出长长的呻吟。旋梯上积着薄灰，只有朝海那一侧的扶手被磨得发亮。\n\n二楼的值班桌上放着一本蓝布账本。每到退潮，看守人都会记下来信的数量和门牌号。翻到后面，我发现同一天出现了两次记录，字迹却不一样。\n\n最后一次记录停在三年前的秋天，页脚压着一张车票。车票背面是外婆的名字，日期正是她离开港城的那天。'
  },
  {
    id: 'ch3',
    title: '第三章 退潮之前',
    summary: '退潮只剩半小时，主角带着账本走向防波堤。',
    content:
      '手机上的潮汐提醒亮起来，距离最低水位还有三十分钟。我把账本塞进外套内侧，沿着石阶跑向防波堤。\n\n海水退得很快，露出平时看不见的礁石和一排旧木桩。木桩上系着细绳，一直延伸到灯塔底座。绳子的尽头挂着一只铁皮盒，盒盖被海风磨得发白。\n\n我回头看灯塔，顶层的窗后有一盏小灯亮了一下，又很快熄灭。风从海上吹来，带着和那封信一样的潮气。'
  }
];

export function createInitialState() {
  return {
    title: '雾港来信',
    inspiration: INSPIRATION_SAMPLES[0].text,
    pov: 'first',
    activeChapterId: CHAPTER_SEEDS[0].id,
    chapters: CHAPTER_SEEDS.map((chapter) => ({ ...chapter }))
  };
}

export function resetStory() {
  return createInitialState();
}

function cloneState(state) {
  return {
    title: state.title,
    inspiration: state.inspiration,
    pov: state.pov,
    activeChapterId: state.activeChapterId,
    chapters: state.chapters.map((chapter) => ({ ...chapter }))
  };
}

export function getPovLabel(id) {
  const found = POV_OPTIONS.find((item) => item.id === id);
  return found ? found.label : '';
}

export function setTitle(state, value) {
  const next = cloneState(state);
  next.title = String(value == null ? '' : value).slice(0, 60);
  return next;
}

export function setInspiration(state, value) {
  const next = cloneState(state);
  next.inspiration = String(value == null ? '' : value).slice(0, 240);
  return next;
}

export function setPov(state, id) {
  if (!POV_OPTIONS.some((item) => item.id === id)) throw new RangeError(`未知视角 ${id}`);
  const next = cloneState(state);
  next.pov = id;
  return next;
}

export function applyInspirationSample(state, sampleId) {
  const sample = INSPIRATION_SAMPLES.find((item) => item.id === sampleId);
  if (!sample) throw new RangeError(`未知灵感样本 ${sampleId}`);
  const next = cloneState(state);
  next.inspiration = sample.text.slice(0, 240);
  return next;
}

export function setActiveChapter(state, chapterId) {
  if (!state.chapters.some((chapter) => chapter.id === chapterId)) {
    throw new RangeError(`未知章节 ${chapterId}`);
  }
  const next = cloneState(state);
  next.activeChapterId = chapterId;
  return next;
}

export function setChapterTitle(state, chapterId, value) {
  if (!state.chapters.some((chapter) => chapter.id === chapterId)) {
    throw new RangeError(`未知章节 ${chapterId}`);
  }
  const next = cloneState(state);
  const chapter = next.chapters.find((item) => item.id === chapterId);
  chapter.title = String(value == null ? '' : value).slice(0, 60);
  return next;
}

export function setChapterContent(state, chapterId, value) {
  if (!state.chapters.some((chapter) => chapter.id === chapterId)) {
    throw new RangeError(`未知章节 ${chapterId}`);
  }
  const next = cloneState(state);
  const chapter = next.chapters.find((item) => item.id === chapterId);
  chapter.content = String(value == null ? '' : value).slice(0, 6000);
  return next;
}

export function getActiveChapter(state) {
  const found = state.chapters.find((chapter) => chapter.id === state.activeChapterId);
  return found ? { ...found } : null;
}

export function countChars(text) {
  return String(text == null ? '' : text).replace(/\s+/g, '').length;
}

export function totalChars(state) {
  return state.chapters.reduce((sum, chapter) => sum + countChars(chapter.content), 0);
}

export function chapterStats(state) {
  return state.chapters.map((chapter) => ({
    id: chapter.id,
    title: chapter.title.trim() || '未命名章节',
    chars: countChars(chapter.content),
    active: chapter.id === state.activeChapterId
  }));
}

function safeMarkdownText(value, fallback) {
  const text = String(value == null ? '' : value).trim();
  return text || fallback;
}

// 导出当前实际编辑后的 Markdown，保留章节顺序与用户输入文本。
export function exportMarkdown(state) {
  const title = safeMarkdownText(state.title, '未命名稿件');
  const inspiration = safeMarkdownText(state.inspiration, '暂无灵感记录');
  const pov = getPovLabel(state.pov) || '未选择视角';
  const blocks = [`# ${title}`, '', '## 灵感', '', inspiration, '', '## 视角', '', pov, ''];
  for (const chapter of state.chapters) {
    const chapterTitle = safeMarkdownText(chapter.title, '未命名章节');
    const content = String(chapter.content == null ? '' : chapter.content).trim();
    blocks.push(`## ${chapterTitle}`, '', content || '（本章暂无内容）', '');
  }
  return `${blocks.join('\n').trimEnd()}\n`;
}

export function exportFilename(state) {
  const raw = safeMarkdownText(state.title, '故事工坊样稿');
  const cleaned = raw
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${cleaned || '故事工坊样稿'}.md`;
}

export function sampleById(id) {
  return INSPIRATION_SAMPLES.find((item) => item.id === id) || null;
}
