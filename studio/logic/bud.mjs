// 新芽 · 植物养护纯逻辑，所有建议来自显式规则表，不依赖图像或模型。
export const PLANTS = [
  {
    id: 'pothos',
    name: '绿萝',
    latin: 'Epipremnum aureum',
    tagline: '藤蔓垂落，心形叶带浅色叶脉',
    tip: '绿萝喜明亮散射光与微湿土壤，耐阴但长期缺光会徒长。',
    rule: '规则 P1 · 绿萝 明亮散射光 + 微湿土壤'
  },
  {
    id: 'monstera',
    name: '龟背竹',
    latin: 'Monstera deliciosa',
    tagline: '开裂大叶，气生根攀附向上',
    tip: '龟背竹喜明亮散射光与通风环境，叶面长期积水容易留下斑痕。',
    rule: '规则 P2 · 龟背竹 散射光 + 良好通风'
  },
  {
    id: 'fiddle',
    name: '琴叶榕',
    latin: 'Ficus lyrata',
    tagline: '提琴形厚叶，直立主干',
    tip: '琴叶榕喜稳定光照与间干间湿，忌频繁挪动和盆土长期积水。',
    rule: '规则 P3 · 琴叶榕 稳定光照 + 间干间湿'
  }
];

export const SYMPTOMS = [
  { id: 'none', label: '状态平稳' },
  { id: 'yellow', label: '叶片发黄' },
  { id: 'brown', label: '叶尖焦褐' },
  { id: 'spots', label: '叶面斑点或白粉' },
  { id: 'droop', label: '整株萎蔫' }
];

export const SOILS = [
  { id: 'dry', label: '干燥发白' },
  { id: 'moist', label: '微湿透气' },
  { id: 'wet', label: '湿润积水' }
];

export const LIGHTS = [
  { id: 'direct', label: '强烈直射' },
  { id: 'bright', label: '明亮散射' },
  { id: 'low', label: '阴暗少光' }
];

export const SOIL_RULES = {
  dry: {
    id: 'S1',
    title: '沿盆边缓慢浇透',
    detail: '土壤已干，沿盆边缓慢浇水至底孔出水，随后倒掉托盘积水。',
    basis: '规则 S1 · 土壤干燥 → 缓慢浇透'
  },
  moist: {
    id: 'S2',
    title: '暂不浇水先探土',
    detail: '土壤微湿，先不补水，手指插入两厘米确认湿度后再决定。',
    basis: '规则 S2 · 土壤微湿 → 暂缓浇水'
  },
  wet: {
    id: 'S3',
    title: '控水并加强通风',
    detail: '土壤偏湿，暂停浇水并加强通风，检查底孔是否堵塞。',
    basis: '规则 S3 · 土壤积水 → 控水通风'
  }
};

export const SYMPTOM_RULES = {
  none: {
    id: 'Y1',
    title: '保持当前养护节奏',
    detail: '状态平稳，保持现有浇水频率，每周转动花盆让受光更均匀。',
    basis: '规则 Y1 · 状态平稳 → 维持节奏'
  },
  yellow: {
    id: 'Y2',
    title: '先排查水分与光照',
    detail: '叶片发黄常与水分和光照失衡有关，对照盆土湿度调整，剪除完全黄叶。',
    basis: '规则 Y2 · 叶片发黄 → 排查水分与光照'
  },
  brown: {
    id: 'Y3',
    title: '增湿并避开正午直射',
    detail: '叶尖焦褐常见于空气干燥或强光灼伤，提高环境湿度并避开正午直射。',
    basis: '规则 Y3 · 叶尖焦褐 → 增湿避晒'
  },
  spots: {
    id: 'Y4',
    title: '隔离观察并剪除病叶',
    detail: '叶面斑点先与其他盆栽隔开，剪除病叶，避免叶面长时间积水。',
    basis: '规则 Y4 · 叶面斑点 → 隔离剪叶'
  },
  droop: {
    id: 'Y5',
    title: '先辨干湿再决定补水',
    detail: '整株萎蔫先摸盆土判断缺水还是积水，再决定浇透或控水通风。',
    basis: '规则 Y5 · 整株萎蔫 → 先辨干湿'
  }
};

export const LIGHT_RULES = {
  direct: {
    id: 'L1',
    basis: '规则 L1 · 强烈直射 → 遮阴避晒'
  },
  bright: {
    id: 'L2',
    title: '保持明亮散射光',
    detail: '当前是明亮散射光，适合大多数室内绿植，保持叶片朝向光源。',
    basis: '规则 L2 · 明亮散射 → 保持光照'
  },
  low: {
    id: 'L3',
    title: '逐步移到明亮处',
    detail: '光照偏弱容易徒长，分几天逐步移到明亮处，避免一次暴晒。',
    basis: '规则 L3 · 阴暗少光 → 逐步补光'
  }
};

const DEFAULT_OBS = { symptom: 'none', soil: 'moist', light: 'bright' };
export const DEFAULT_DAY = '2026-03-08';

const symptomMap = new Map(SYMPTOMS.map((item) => [item.id, item]));
const soilMap = new Map(SOILS.map((item) => [item.id, item]));
const lightMap = new Map(LIGHTS.map((item) => [item.id, item]));
const plantMap = new Map(PLANTS.map((item) => [item.id, item]));

export function getPlant(id) {
  return plantMap.get(id) || null;
}

export function getLabel(list, id) {
  const map = list === SYMPTOMS ? symptomMap : list === SOILS ? soilMap : lightMap;
  const found = map.get(id);
  return found ? found.label : '';
}

function assertPlant(plantId) {
  const plant = plantMap.get(plantId);
  if (!plant) throw new RangeError(`未知盆栽 ${plantId}`);
  return plant;
}

export function validateObservation(obs) {
  const errors = [];
  if (!obs || typeof obs !== 'object') {
    return ['观察条件缺失'];
  }
  if (!symptomMap.has(obs.symptom)) errors.push('观察症状无效');
  if (!soilMap.has(obs.soil)) errors.push('土壤情况无效');
  if (!lightMap.has(obs.light)) errors.push('光线条件无效');
  return errors;
}

export function observationSignature(plantId, obs) {
  return `${plantId}|${obs.symptom}|${obs.soil}|${obs.light}`;
}

// 根据盆栽、症状、土壤、光线生成四条建议，每条都带规则依据。
export function advise(plantId, obs) {
  const plant = assertPlant(plantId);
  const errors = validateObservation(obs);
  if (errors.length) throw new RangeError(errors.join('，'));

  const soilRule = SOIL_RULES[obs.soil];
  const symptomRule = SYMPTOM_RULES[obs.symptom];
  const lightBase = LIGHT_RULES[obs.light];

  let lightAdvice;
  if (obs.light === 'direct') {
    if (plant.id === 'fiddle') {
      lightAdvice = {
        id: 'L1-F',
        title: '午间遮挡直射光',
        detail: '琴叶榕可耐较多光照，但正午直射仍需遮挡，避免叶面灼伤。',
        basis: '规则 L1-F · 强烈直射 + 琴叶榕 → 午间遮阴'
      };
    } else {
      lightAdvice = {
        id: 'L1-S',
        title: '移到明亮散射光处',
        detail: `${plant.name}忌强烈直射，移到明亮散射光处，避免叶面灼伤。`,
        basis: `规则 L1-S · 强烈直射 + ${plant.name} → 避晒`
      };
    }
  } else {
    lightAdvice = {
      id: lightBase.id,
      title: lightBase.title,
      detail: lightBase.detail,
      basis: lightBase.basis
    };
  }

  const advice = [
    { id: soilRule.id, kind: 'soil', title: soilRule.title, detail: soilRule.detail, basis: soilRule.basis },
    { id: symptomRule.id, kind: 'symptom', title: symptomRule.title, detail: symptomRule.detail, basis: symptomRule.basis },
    { id: lightAdvice.id, kind: 'light', title: lightAdvice.title, detail: lightAdvice.detail, basis: lightAdvice.basis },
    { id: plant.rule, kind: 'plant', title: `${plant.name}的养护要点`, detail: plant.tip, basis: plant.rule }
  ];

  return {
    plantId,
    obs: { ...obs },
    signature: observationSignature(plantId, obs),
    advice
  };
}

function clonePlant(entry) {
  return {
    draft: { ...entry.draft },
    archive: entry.archive.map((item) => ({ ...item, obs: { ...item.obs }, advice: item.advice.map((a) => ({ ...a })) })),
    task: entry.task ? { ...entry.task } : null
  };
}

function cloneState(state) {
  const plants = {};
  for (const [id, entry] of Object.entries(state.plants)) plants[id] = clonePlant(entry);
  return { activePlant: state.activePlant, today: state.today, plants };
}

export function createInitialState(options = {}) {
  const today = typeof options.today === 'string' && options.today ? options.today : DEFAULT_DAY;
  const plants = {};
  for (const plant of PLANTS) {
    plants[plant.id] = {
      draft: { ...DEFAULT_OBS },
      archive: [],
      task: null
    };
  }
  return { activePlant: PLANTS[0].id, today, plants };
}

export function resetBud(options = {}) {
  return createInitialState(options);
}

export function setActivePlant(state, plantId) {
  assertPlant(plantId);
  const next = cloneState(state);
  next.activePlant = plantId;
  return next;
}

export function setObservation(state, plantId, key, value) {
  assertPlant(plantId);
  if (!['symptom', 'soil', 'light'].includes(key)) throw new RangeError(`未知观察字段 ${key}`);
  const map = key === 'symptom' ? symptomMap : key === 'soil' ? soilMap : lightMap;
  if (!map.has(value)) throw new RangeError(`无效的${key}取值 ${value}`);
  const next = cloneState(state);
  next.plants[plantId].draft[key] = value;
  return next;
}

export function getAdvice(state, plantId) {
  assertPlant(plantId);
  return advise(plantId, state.plants[plantId].draft);
}

export function saveAssessment(state, plantId, day = state.today) {
  const plant = assertPlant(plantId);
  const entry = state.plants[plantId];
  const result = advise(plantId, entry.draft);
  const duplicate = entry.archive.some(
    (item) => item.day === day && item.signature === result.signature
  );
  if (duplicate) {
    return { ok: true, duplicate: true, entry: null, state: cloneState(state) };
  }
  const next = cloneState(state);
  const archiveEntry = {
    id: `${plant.id}-${entry.archive.length + 1}`,
    day,
    signature: result.signature,
    obs: { ...result.obs },
    advice: result.advice.map((item) => ({ ...item }))
  };
  next.plants[plantId].archive.push(archiveEntry);
  return { ok: true, duplicate: false, entry: archiveEntry, state: next };
}

function taskTitleFor(plantId, obs) {
  const plant = assertPlant(plantId);
  const advice = advise(plantId, obs);
  return `${plant.name} · ${advice.advice[0].title}与观察`;
}

export function getTask(state, plantId, day = state.today) {
  assertPlant(plantId);
  const task = state.plants[plantId].task;
  if (!task || task.day !== day) return null;
  return { ...task };
}

export function addTask(state, plantId, day = state.today) {
  assertPlant(plantId);
  const existing = state.plants[plantId].task;
  if (existing && existing.day === day) {
    return { ok: true, duplicate: true, task: { ...existing }, state: cloneState(state) };
  }
  const next = cloneState(state);
  const obs = next.plants[plantId].draft;
  const task = {
    id: `${plantId}-${day}`,
    day,
    title: taskTitleFor(plantId, obs),
    done: false
  };
  next.plants[plantId].task = task;
  return { ok: true, duplicate: false, task: { ...task }, state: next };
}

export function completeTask(state, plantId, day = state.today) {
  assertPlant(plantId);
  const task = state.plants[plantId].task;
  if (!task || task.day !== day) {
    return { ok: false, reason: 'missing', state: cloneState(state) };
  }
  const next = cloneState(state);
  const changed = !next.plants[plantId].task.done;
  next.plants[plantId].task.done = true;
  return { ok: true, changed, task: { ...next.plants[plantId].task }, state: next };
}

export function reopenTask(state, plantId, day = state.today) {
  assertPlant(plantId);
  const task = state.plants[plantId].task;
  if (!task || task.day !== day) {
    return { ok: false, reason: 'missing', state: cloneState(state) };
  }
  const next = cloneState(state);
  const changed = next.plants[plantId].task.done;
  next.plants[plantId].task.done = false;
  return { ok: true, changed, task: { ...next.plants[plantId].task }, state: next };
}

export function removeTask(state, plantId, day = state.today) {
  assertPlant(plantId);
  const task = state.plants[plantId].task;
  if (!task || task.day !== day) {
    return { ok: false, reason: 'missing', state: cloneState(state) };
  }
  const next = cloneState(state);
  next.plants[plantId].task = null;
  return { ok: true, state: next };
}

export function summarizeObservation(obs) {
  return `${getLabel(SYMPTOMS, obs.symptom)} · ${getLabel(SOILS, obs.soil)} · ${getLabel(LIGHTS, obs.light)}`;
}
