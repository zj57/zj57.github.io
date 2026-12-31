// 路由与应用元数据，供外壳和离线测试共用。
export const APPS = [
  {
    id: 'bud',
    name: '新芽',
    full: '新芽 · 植物养护',
    short: '植物养护',
    desc: '观察叶片、盆土和光线，安排养护任务。',
    accent: '#7fe0a8'
  },
  {
    id: 'care',
    name: '轻记',
    full: '轻记 · 慢病管理',
    short: '慢病管理',
    desc: '用虚构计划演示今日任务、午餐打卡与七日趋势的联动。',
    accent: '#7dd3fc'
  },
  {
    id: 'lens',
    name: '植鉴',
    full: '植鉴 · 病害评测',
    short: '病害评测',
    desc: '六个植物样例，修改示例预测，实时查看准确率、宏平均 F1 与混淆矩阵。',
    accent: '#fbbf77'
  },
  {
    id: 'desk',
    name: '云帆 Work',
    full: '云帆 Work · 报修协作',
    short: '报修协作',
    desc: '员工提交，IT 接单处理，验收退回与再次处理，全程审计留痕。',
    accent: '#8ea8ff'
  },
  {
    id: 'story',
    name: '故事工坊',
    full: '小说写作 Agent · 故事工坊',
    short: '故事工坊',
    desc: '编辑原创样稿的标题、灵感、视角与章节，导出实际修改的 Markdown。',
    accent: '#e7c98f'
  },
  {
    id: 'map',
    name: '作品星图',
    full: '作品星图 · 3D 项目关系图',
    short: '作品星图',
    desc: '拖动旋转三维作品网络，选中节点查看关联原因并打开项目。',
    accent: '#b79cff'
  }
];

export const APP_IDS = APPS.map((app) => app.id);
export const DEFAULT_APP = 'bud';

export function isValidApp(id) {
  return typeof id === 'string' && APP_IDS.includes(id);
}

export function normalizeApp(id) {
  return isValidApp(id) ? id : DEFAULT_APP;
}

export function getApp(id) {
  const found = APPS.find((app) => app.id === normalizeApp(id));
  return found;
}

// 接受 '?app=care'、'app=care' 或完整查询串，未知值与空值回退到 bud。
export function parseRoute(search = '') {
  const raw = String(search || '').replace(/^\?/, '');
  const params = new URLSearchParams(raw);
  const value = params.get('app');
  const valid = isValidApp(value);
  return {
    app: valid ? value : DEFAULT_APP,
    requested: value,
    fallback: value !== null && !valid
  };
}

export function routeUrl(id) {
  return `?app=${normalizeApp(id)}`;
}
