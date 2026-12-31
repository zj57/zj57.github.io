// 轻记 · 慢病管理纯逻辑，只使用虚构的每日计划与午餐记录，不含医学建议。
export const TOTAL_TASKS = 5;

// 固定的一周示例数据，日期与任务均为虚构。
export const SAMPLE_DAYS = [
  { date: '2026-03-02', weekday: '周一' },
  { date: '2026-03-03', weekday: '周二' },
  { date: '2026-03-04', weekday: '周三' },
  { date: '2026-03-05', weekday: '周四' },
  { date: '2026-03-06', weekday: '周五' },
  { date: '2026-03-07', weekday: '周六' },
  { date: '2026-03-08', weekday: '周日' }
];
export const TODAY_INDEX = 6;

export const TASKS = [
  {
    id: 'water',
    title: '晨起温水',
    detail: '示例任务，起床后慢慢喝一杯温水',
    planNote: '已人工审核 · 晨间补水'
  },
  {
    id: 'walk',
    title: '早餐后散步',
    detail: '示例任务，饭后在小区缓步走一小圈',
    planNote: '已人工审核 · 轻量活动'
  },
  {
    id: 'lunch',
    title: '午餐打卡',
    detail: '示例任务，在午餐区选择并提交一份记录',
    planNote: '已人工审核 · 午餐记录'
  },
  {
    id: 'stretch',
    title: '午后拉伸',
    detail: '示例任务，午后做五分钟肩颈放松',
    planNote: '已人工审核 · 午后放松'
  },
  {
    id: 'sleep',
    title: '晚间作息记录',
    detail: '示例任务，睡前记下今天的入睡准备时间',
    planNote: '已人工审核 · 作息记录'
  }
];

export const LUNCH_OPTIONS = [
  { id: 'home', label: '家常清淡餐' },
  { id: 'canteen', label: '食堂套餐' },
  { id: 'bento', label: '自带便当' },
  { id: 'noodles', label: '面食简餐' }
];

export const PLAN_REVIEW = {
  title: '示例方案 · 每日节律',
  reviewer: '示例审核人 林舟',
  note: '本方案为虚构演示内容，已经人工审核，不构成医学建议。'
};

const TASK_IDS = TASKS.map((task) => task.id);
const optionMap = new Map(LUNCH_OPTIONS.map((item) => [item.id, item]));

// 初始今日完成 2 项，即晨起温水与早餐后散步。
const INITIAL_DONE = [
  ['water', 'walk', 'stretch'],
  ['water', 'walk', 'stretch', 'sleep'],
  ['water', 'walk'],
  ['water', 'walk', 'lunch', 'stretch', 'sleep'],
  ['water', 'walk', 'stretch'],
  ['water', 'walk', 'stretch', 'sleep'],
  ['water', 'walk']
];

const INITIAL_LUNCH = {
  3: { optionId: 'bento', note: '示例记录，自带便当' }
};

function assertDayIndex(index) {
  if (!Number.isInteger(index) || index < 0 || index >= SAMPLE_DAYS.length) {
    throw new RangeError(`无效日期序号 ${index}`);
  }
}

function makeDay(index) {
  const done = new Set(INITIAL_DONE[index]);
  const tasks = {};
  for (const id of TASK_IDS) {
    tasks[id] = done.has(id);
  }
  const lunch = tasks.lunch && INITIAL_LUNCH[index]
    ? { optionId: INITIAL_LUNCH[index].optionId, note: INITIAL_LUNCH[index].note }
    : null;
  return { index, date: SAMPLE_DAYS[index].date, weekday: SAMPLE_DAYS[index].weekday, tasks, lunch };
}

export function createInitialState() {
  const days = SAMPLE_DAYS.map((_, index) => makeDay(index));
  return { selectedDay: TODAY_INDEX, days };
}

export function resetCare() {
  return createInitialState();
}

function cloneState(state) {
  return {
    selectedDay: state.selectedDay,
    days: state.days.map((day) => ({
      index: day.index,
      date: day.date,
      weekday: day.weekday,
      tasks: { ...day.tasks },
      lunch: day.lunch ? { ...day.lunch } : null
    }))
  };
}

export function dayProgress(day) {
  const done = TASK_IDS.reduce((sum, id) => sum + (day.tasks[id] ? 1 : 0), 0);
  return { done, total: TOTAL_TASKS, ratio: done / TOTAL_TASKS, remaining: TOTAL_TASKS - done };
}

export function setSelectedDay(state, index) {
  assertDayIndex(index);
  const next = cloneState(state);
  next.selectedDay = index;
  return next;
}

export function getSelectedDay(state) {
  return cloneState(state).days[state.selectedDay];
}

export function toggleTask(state, dayIndex, taskId) {
  assertDayIndex(dayIndex);
  if (!TASK_IDS.includes(taskId)) {
    return { ok: false, reason: 'unknown-task', state: cloneState(state) };
  }
  if (taskId === 'lunch') {
    return { ok: false, reason: 'lunch-via-checkin', state: cloneState(state) };
  }
  const next = cloneState(state);
  const tasks = next.days[dayIndex].tasks;
  tasks[taskId] = !tasks[taskId];
  return { ok: true, changed: true, state: next };
}

export function submitLunch(state, dayIndex, { optionId, note = '' } = {}) {
  assertDayIndex(dayIndex);
  if (!optionMap.has(optionId)) {
    return { ok: false, reason: 'no-option', state: cloneState(state) };
  }
  const next = cloneState(state);
  const day = next.days[dayIndex];
  const existed = Boolean(day.lunch && day.tasks.lunch);
  const cleanNote = String(note == null ? '' : note).trim().slice(0, 80);
  day.tasks.lunch = true;
  day.lunch = { optionId, note: cleanNote };
  return { ok: true, updated: existed, state: next };
}

export function cancelLunch(state, dayIndex) {
  assertDayIndex(dayIndex);
  const next = cloneState(state);
  const day = next.days[dayIndex];
  const changed = Boolean(day.lunch || day.tasks.lunch);
  day.tasks.lunch = false;
  day.lunch = null;
  return { ok: true, changed, state: next };
}

export function trendData(state) {
  return state.days.map((day, index) => {
    const progress = dayProgress(day);
    return {
      index,
      date: day.date,
      weekday: day.weekday,
      done: progress.done,
      total: progress.total,
      ratio: progress.ratio,
      selected: index === state.selectedDay,
      isToday: index === TODAY_INDEX
    };
  });
}

export function getLunchOption(optionId) {
  return optionMap.get(optionId) || null;
}
