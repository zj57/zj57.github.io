// 植鉴 · 病害评测纯逻辑。仅含六个示例样例与示例预测，不代表模型实测结果。
export const LABELS = ['健康', '白粉病', '叶斑病', '根腐病'];

export const SAMPLES = [
  {
    id: 'rose-healthy',
    plant: '月季',
    name: '月季 · 健康枝叶',
    reference: '健康',
    initialPrediction: '健康',
    art: 'rose-healthy',
    imageUncertainty: '叶片边缘略失焦，细小锯齿不清晰',
    envUncertainty: '环境与拍摄时间未知，需结合养护记录。'
  },
  {
    id: 'rose-powdery',
    plant: '月季',
    name: '月季 · 白粉病',
    reference: '白粉病',
    initialPrediction: '白粉病',
    art: 'rose-powdery',
    imageUncertainty: '白色粉层与反光相近，局部纹理难辨',
    envUncertainty: '环境与拍摄时间未知，需结合养护记录。'
  },
  {
    id: 'monstera-healthy',
    plant: '龟背竹',
    name: '龟背竹 · 健康叶片',
    reference: '健康',
    initialPrediction: '叶斑病',
    art: 'monstera-healthy',
    imageUncertainty: '叶面有灰尘反光，可能被误看作浅色斑点',
    envUncertainty: '环境与拍摄时间未知，需结合养护记录。'
  },
  {
    id: 'monstera-spot',
    plant: '龟背竹',
    name: '龟背竹 · 叶斑病',
    reference: '叶斑病',
    initialPrediction: '叶斑病',
    art: 'monstera-spot',
    imageUncertainty: '病斑边缘与叶脉重叠，边界略模糊',
    envUncertainty: '环境与拍摄时间未知，需结合养护记录。'
  },
  {
    id: 'azalea-healthy',
    plant: '杜鹃',
    name: '杜鹃 · 健康植株',
    reference: '健康',
    initialPrediction: '根腐病',
    art: 'azalea-healthy',
    imageUncertainty: '盆土被叶片遮挡，根系完全不可见',
    envUncertainty: '环境与拍摄时间未知，需结合养护记录。'
  },
  {
    id: 'azalea-rootrot',
    plant: '杜鹃',
    name: '杜鹃 · 根腐病',
    reference: '根腐病',
    initialPrediction: '根腐病',
    art: 'azalea-rootrot',
    imageUncertainty: '只看地上部无法确认根腐，还需检查根系',
    envUncertainty: '环境与拍摄时间未知，需结合养护记录。'
  }
];

const sampleMap = new Map(SAMPLES.map((sample) => [sample.id, sample]));

export function getSample(id) {
  return sampleMap.get(id) || null;
}

export function createInitialState() {
  const predictions = {};
  for (const sample of SAMPLES) predictions[sample.id] = sample.initialPrediction;
  return {
    predictions,
    onlyErrors: false,
    activeSampleId: SAMPLES[0].id
  };
}

export function resetLens() {
  return createInitialState();
}

function cloneState(state) {
  return {
    predictions: { ...state.predictions },
    onlyErrors: Boolean(state.onlyErrors),
    activeSampleId: state.activeSampleId
  };
}

export function setPrediction(state, sampleId, label) {
  if (!sampleMap.has(sampleId)) throw new RangeError(`未知样例 ${sampleId}`);
  if (!LABELS.includes(label)) throw new RangeError(`未知标签 ${label}`);
  const next = cloneState(state);
  next.predictions[sampleId] = label;
  return next;
}

export function setOnlyErrors(state, flag) {
  const next = cloneState(state);
  next.onlyErrors = Boolean(flag);
  return next;
}

export function setActiveSample(state, sampleId) {
  if (!sampleMap.has(sampleId)) throw new RangeError(`未知样例 ${sampleId}`);
  const next = cloneState(state);
  next.activeSampleId = sampleId;
  return next;
}

export function isCorrect(sample, predictions) {
  return predictions[sample.id] === sample.reference;
}

export function visibleSamples(state) {
  return SAMPLES.filter((sample) => !state.onlyErrors || !isCorrect(sample, state.predictions));
}

function normalizePredictionMap(input) {
  if (Array.isArray(input)) {
    const map = {};
    SAMPLES.forEach((sample, index) => {
      const pred = input[index];
      if (!LABELS.includes(pred)) throw new RangeError(`预测标签无效 ${pred}`);
      map[sample.id] = pred;
    });
    return map;
  }
  if (!input || typeof input !== 'object') throw new TypeError('预测集合缺失');
  const map = {};
  for (const sample of SAMPLES) {
    const pred = input[sample.id];
    if (!LABELS.includes(pred)) throw new RangeError(`预测标签无效 ${sample.id}`);
    map[sample.id] = pred;
  }
  return map;
}

// 精确计算准确率、四类混淆矩阵、每类 P/R/F1 与宏平均 F1，零分母统一归零。
export function computeMetrics(predictionsInput) {
  const predictions = normalizePredictionMap(predictionsInput);
  const indexOf = new Map(LABELS.map((label, index) => [label, index]));
  const matrix = LABELS.map(() => LABELS.map(() => 0));

  for (const sample of SAMPLES) {
    const truthIdx = indexOf.get(sample.reference);
    const predIdx = indexOf.get(predictions[sample.id]);
    matrix[truthIdx][predIdx] += 1;
  }

  let correct = 0;
  const perClass = LABELS.map((label, classIndex) => {
    const tp = matrix[classIndex][classIndex];
    let fp = 0;
    let fn = 0;
    for (let i = 0; i < LABELS.length; i += 1) {
      if (i !== classIndex) {
        fp += matrix[i][classIndex];
        fn += matrix[classIndex][i];
      }
    }
    const support = tp + fn;
    const predicted = tp + fp;
    const precision = predicted === 0 ? 0 : tp / predicted;
    const recall = support === 0 ? 0 : tp / support;
    const denom = precision + recall;
    const f1 = denom === 0 ? 0 : (2 * precision * recall) / denom;
    correct += tp;
    return { label, tp, fp, fn, support, predicted, precision, recall, f1 };
  });

  const total = SAMPLES.length;
  const accuracy = total === 0 ? 0 : correct / total;
  const macroF1 = perClass.reduce((sum, item) => sum + item.f1, 0) / LABELS.length;
  const macroPrecision = perClass.reduce((sum, item) => sum + item.precision, 0) / LABELS.length;
  const macroRecall = perClass.reduce((sum, item) => sum + item.recall, 0) / LABELS.length;

  return {
    total,
    correct,
    errors: total - correct,
    accuracy,
    macroF1,
    macroPrecision,
    macroRecall,
    perClass,
    matrix
  };
}

export function sampleRows(predictionsInput) {
  const predictions = normalizePredictionMap(predictionsInput);
  return SAMPLES.map((sample) => ({
    sample,
    prediction: predictions[sample.id],
    correct: predictions[sample.id] === sample.reference
  }));
}

function csvCell(value) {
  const text = String(value == null ? '' : value);
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

// 导出带 UTF-8 BOM 的 CSV，字段顺序固定，便于离线复核。
export function buildCsv(predictionsInput) {
  const predictions = normalizePredictionMap(predictionsInput);
  const header = [
    'sample_id',
    'plant',
    'reference_label',
    'predicted_label',
    'correct',
    'image_uncertainty',
    'environment_uncertainty'
  ];
  const lines = [header.join(',')];
  for (const sample of SAMPLES) {
    const prediction = predictions[sample.id];
    lines.push(
      [
        csvCell(sample.id),
        csvCell(sample.plant),
        csvCell(sample.reference),
        csvCell(prediction),
        csvCell(prediction === sample.reference ? 'yes' : 'no'),
        csvCell(sample.imageUncertainty),
        csvCell(sample.envUncertainty)
      ].join(',')
    );
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export function percent(value, digits = 1) {
  return `${(value * 100).toFixed(digits)}%`;
}

export function fixed(value, digits = 3) {
  return Number(value).toFixed(digits);
}
