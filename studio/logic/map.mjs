// 作品星图纯逻辑，仅包含公开作品数据与三维投影、标签避让计算。
export const NODES = [
  {
    id: 'bud',
    name: '新芽',
    subtitle: '植物养护',
    kind: 'interactive',
    href: '?app=bud',
    x: -0.9,
    y: 0.55,
    z: 0.35,
    summary: '选择观察条件获得有规则依据的养护建议，并管理今日养护任务。'
  },
  {
    id: 'care',
    name: '轻记',
    subtitle: '慢病管理',
    kind: 'interactive',
    href: '?app=care',
    x: 0.15,
    y: 0.82,
    z: -0.42,
    summary: '用虚构计划演示今日任务、午餐打卡与七日趋势的联动。'
  },
  {
    id: 'lens',
    name: '植鉴',
    subtitle: '病害评测',
    kind: 'interactive',
    href: '?app=lens',
    x: 1.05,
    y: 0.42,
    z: 0.2,
    summary: '修改六份植物样例的预测标签，实时计算准确率、宏平均 F1 与混淆矩阵。'
  },
  {
    id: 'desk',
    name: '云帆 Work',
    subtitle: '报修协作',
    kind: 'interactive',
    href: '?app=desk',
    x: -0.78,
    y: -0.5,
    z: -0.38,
    summary: '按角色与状态推进报修工单，保留完整审计时间线。'
  },
  {
    id: 'story',
    name: '故事工坊',
    subtitle: '小说样稿编辑',
    kind: 'interactive',
    href: '?app=story',
    x: 0.62,
    y: -0.48,
    z: 0.68,
    summary: '编辑原创样稿的标题、灵感、视角与章节，导出实际修改的 Markdown。'
  },
  {
    id: 'review',
    name: '小记',
    subtitle: '上线评审',
    kind: 'site',
    href: '../review/',
    x: -1.72,
    y: 0.18,
    z: -0.52,
    summary: '对照用户反馈和产品原文，判断新版能否上线。'
  },
  {
    id: 'trace',
    name: '描形',
    subtitle: '图片转 SVG',
    kind: 'site',
    href: '../trace/',
    x: -1.42,
    y: 1.02,
    z: 0.52,
    summary: '拖动分隔线对比原图与矢量描摹结果，调整轮廓并下载 SVG。'
  },
  {
    id: 'palette',
    name: '色谱',
    subtitle: '界面配色',
    kind: 'site',
    href: '../palette/',
    x: -1.28,
    y: -0.92,
    z: 0.72,
    summary: '锁定主色，为文章界面换配色并检查文字对比度。'
  },
  {
    id: 'warehouse',
    name: '寻径',
    subtitle: '仓储路径规划',
    kind: 'site',
    href: '../warehouse-q-learning/',
    x: 0.1,
    y: -1.08,
    z: -1.02,
    summary: '修改货架与拥堵区域，对照机器人试路结果与最低成本路线。'
  },
  {
    id: 'ticket',
    name: '分流',
    subtitle: '智能工单台',
    kind: 'site',
    href: '../ticket-triage/',
    x: 1.62,
    y: -0.62,
    z: -0.7,
    summary: '批量整理中文工单，纠正分类并观察人工复核点的变化。'
  },
  {
    id: 'zaojing',
    name: '造景',
    subtitle: '商品视觉工作台',
    kind: 'site',
    href: '../zaojing-product-agent/',
    x: 1.68,
    y: 0.88,
    z: 0.78,
    summary: '对比商品图在两种场景中的呈现，查看换景后的细节保持情况。'
  },
  {
    id: 'matrix',
    name: 'AI Matrix',
    subtitle: '多助手协作提案',
    kind: 'site',
    href: '../ai-matrix/',
    x: 0.18,
    y: 1.34,
    z: 1.02,
    summary: '六页提案记录任务拆解、执行与检查的分工方案。'
  }
];

export const EDGES = [
  { from: 'bud', to: 'lens', reason: '同属植物主题，新芽给养护建议，植鉴展示叶片病害样例' },
  { from: 'bud', to: 'trace', reason: '新芽的植物插画采用矢量轮廓，描形可对比描摹前后细节' },
  { from: 'bud', to: 'palette', reason: '新芽的叶色与界面配色都关注自然低饱和色' },
  { from: 'bud', to: 'care', reason: '都以每日任务与完成反馈组织轻量操作' },
  { from: 'lens', to: 'review', reason: '都把参考结果与示例输出并列，方便逐项复核' },
  { from: 'lens', to: 'ticket', reason: '都用分类标签与人工纠正观察结果变化' },
  { from: 'lens', to: 'palette', reason: '植鉴的标签与矩阵配色需要清晰对比度' },
  { from: 'care', to: 'desk', reason: '都按状态推进任务，并保留可回看的操作记录' },
  { from: 'care', to: 'palette', reason: '环形进度与七日趋势依赖清楚可读的配色' },
  { from: 'care', to: 'review', reason: '都用虚构示例演示交互，并明确区分演示与真实' },
  { from: 'desk', to: 'ticket', reason: '云帆 Work 与分流都围绕工单流转与人工复核' },
  { from: 'desk', to: 'matrix', reason: '提交、处理、验收的角色分工可对照多助手协作提案' },
  { from: 'desk', to: 'warehouse', reason: '设备报修与仓储路径都关注状态流转与处理记录' },
  { from: 'story', to: 'zaojing', reason: '故事工坊提供造景站点下的公开原版写作入口' },
  { from: 'story', to: 'palette', reason: '书籍排版关注纸色、墨色与阅读对比度' },
  { from: 'story', to: 'matrix', reason: '章节结构与协作分工都需要清晰的层次安排' },
  { from: 'story', to: 'trace', reason: '样稿封面与章节装饰使用矢量图形保持清晰' },
  { from: 'review', to: 'matrix', reason: '上线评审与多助手提案都关注交付前的检查环节' },
  { from: 'review', to: 'ticket', reason: '都包含人工判断与复核记录' },
  { from: 'warehouse', to: 'matrix', reason: '路径规划的任务拆解可与多助手分工提案对照' },
  { from: 'ticket', to: 'matrix', reason: '批量工单分流与多助手提案都讨论任务分配' },
  { from: 'trace', to: 'palette', reason: '描形输出矢量图形，色谱帮助挑选界面配色' },
  { from: 'trace', to: 'zaojing', reason: '描形与造景都围绕视觉素材的处理与呈现' }
];

const nodeMap = new Map(NODES.map((node) => [node.id, node]));

export const VIEW_DEFAULTS = { yaw: -0.38, pitch: 0.24, zoom: 1 };
export const CAMERA_DISTANCE = 5.4;
export const MIN_ZOOM = 0.65;
export const MAX_ZOOM = 1.7;

export function getNode(id) {
  return nodeMap.get(id) || null;
}

export function createInitialState() {
  return {
    selectedId: 'bud',
    query: '',
    yaw: VIEW_DEFAULTS.yaw,
    pitch: VIEW_DEFAULTS.pitch,
    zoom: VIEW_DEFAULTS.zoom
  };
}

export function resetMap() {
  return createInitialState();
}

function cloneState(state) {
  return { ...state };
}

export function setQuery(state, value) {
  const next = cloneState(state);
  next.query = String(value == null ? '' : value).replace(/\s+/g, ' ').trimStart().slice(0, 30);
  return next;
}

export function filteredNodes(state) {
  const query = state.query.trim().toLowerCase();
  if (!query) return NODES.slice();
  return NODES.filter((node) => {
    const haystack = `${node.name} ${node.subtitle} ${node.summary} ${node.kind === 'interactive' ? '交互作品' : '公开站'}`.toLowerCase();
    return haystack.includes(query);
  });
}

export function selectNode(state, nodeId) {
  if (nodeId === null || nodeId === undefined || nodeId === '') {
    const next = cloneState(state);
    next.selectedId = null;
    return next;
  }
  if (!nodeMap.has(nodeId)) return cloneState(state);
  const next = cloneState(state);
  next.selectedId = nodeId;
  return next;
}

export function neighborsOf(nodeId) {
  if (!nodeMap.has(nodeId)) return [];
  const list = [];
  for (const edge of EDGES) {
    if (edge.from === nodeId) {
      list.push({ node: nodeMap.get(edge.to), reason: edge.reason, edge });
    } else if (edge.to === nodeId) {
      list.push({ node: nodeMap.get(edge.from), reason: edge.reason, edge });
    }
  }
  return list;
}

export function adjacentIdSet(state) {
  const set = new Set();
  if (!state.selectedId) return set;
  set.add(state.selectedId);
  for (const item of neighborsOf(state.selectedId)) set.add(item.node.id);
  return set;
}

export function isEdgeActive(edge, selectedId) {
  if (!selectedId) return false;
  return edge.from === selectedId || edge.to === selectedId;
}

export function rotateView(state, deltaX, deltaY) {
  const next = cloneState(state);
  next.yaw += Number(deltaX) || 0;
  next.pitch = Math.max(-1.15, Math.min(1.15, next.pitch + (Number(deltaY) || 0)));
  return next;
}

export function zoomView(state, factor) {
  const next = cloneState(state);
  const f = Number(factor) || 1;
  next.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next.zoom * f));
  return next;
}

export function resetView(state) {
  const next = cloneState(state);
  next.yaw = VIEW_DEFAULTS.yaw;
  next.pitch = VIEW_DEFAULTS.pitch;
  next.zoom = VIEW_DEFAULTS.zoom;
  return next;
}

export function normalizeDegrees(radians) {
  let value = radians % (Math.PI * 2);
  if (value > Math.PI) value -= Math.PI * 2;
  if (value < -Math.PI) value += Math.PI * 2;
  return value;
}

// 将节点坐标按偏航与俯仰旋转后做透视投影，返回画布坐标与缩放。
export function projectPoint(node, view, width, height) {
  const cosY = Math.cos(view.yaw);
  const sinY = Math.sin(view.yaw);
  const cosP = Math.cos(view.pitch);
  const sinP = Math.sin(view.pitch);
  const x1 = node.x * cosY + node.z * sinY;
  const z1 = -node.x * sinY + node.z * cosY;
  const y1 = node.y;
  const y2 = y1 * cosP - z1 * sinP;
  const z2 = y1 * sinP + z1 * cosP;
  const depth = z2 + CAMERA_DISTANCE;
  const safeDepth = Math.max(0.6, depth);
  const focal = Math.min(width, height) * 0.95;
  const scale = (focal * view.zoom) / safeDepth;
  return {
    x: width / 2 + x1 * scale,
    y: height / 2 - y2 * scale,
    depth,
    scale,
    visible: depth > 0.6
  };
}

export function projectAll(view, width, height) {
  return NODES.map((node) => {
    const p = projectPoint(node, view, width, height);
    return { node, ...p };
  });
}

export function estimateLabelWidth(text, fontSize = 12) {
  let units = 0;
  for (const ch of String(text)) {
    units += /[\u2e80-\u9fff\uff00-\uffef]/.test(ch) ? 1 : 0.58;
  }
  return Math.ceil(units * fontSize) + 12;
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// 贪心标签避让，按优先级尝试右、左、上、下四个位置，放不下则隐藏。
export function placeLabels(items, width, height, options = {}) {
  const fontSize = options.fontSize || 12;
  const pad = options.pad || 4;
  const h = fontSize + 8;
  const gap = options.gap || 9;
  const sorted = items
    .map((item, index) => ({ ...item, _index: index }))
    .sort((a, b) => {
      if ((b.priority || 0) !== (a.priority || 0)) return (b.priority || 0) - (a.priority || 0);
      return a._index - b._index;
    });

  const placed = [];
  const results = new Array(items.length);

  for (const item of sorted) {
    const w = item.width || estimateLabelWidth(item.text, fontSize);
    if (w > width - pad * 2) {
      results[item._index] = { id: item.id, visible: false, box: null };
      continue;
    }
    const candidates = [
      { x: item.x + gap, y: item.y - h / 2 },
      { x: item.x - gap - w, y: item.y - h / 2 },
      { x: item.x - w / 2, y: item.y - gap - h },
      { x: item.x - w / 2, y: item.y + gap }
    ];
    let chosen = null;
    for (const raw of candidates) {
      const x = Math.max(pad, Math.min(width - w - pad, raw.x));
      const y = Math.max(pad, Math.min(height - h - pad, raw.y));
      const box = { x, y, w, h };
      if (!placed.some((other) => overlaps(box, other))) {
        chosen = box;
        break;
      }
    }
    if (chosen) {
      placed.push(chosen);
      results[item._index] = { id: item.id, visible: true, box: chosen };
    } else {
      results[item._index] = { id: item.id, visible: false, box: null };
    }
  }

  return results;
}
