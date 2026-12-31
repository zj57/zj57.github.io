import {
  LABELS,
  SAMPLES,
  createInitialState,
  resetLens,
  setPrediction,
  setOnlyErrors,
  setActiveSample,
  visibleSamples,
  computeMetrics,
  getSample,
  buildCsv
} from '../logic/lens.mjs';
import { sampleSvg } from '../art/samples.mjs';
import { h, setChildren, downloadText, ICONS } from '../ui.mjs';

function pct(value) {
  return `${(value * 100).toFixed(1)}%`;
}

function fixed3(value) {
  return Number(value).toFixed(3);
}

export function mount(root) {
  let state = createInitialState();
  let status = '';

  function render() {
    const activeEl = document.activeElement;
    const focusKey = activeEl && root.contains(activeEl) ? activeEl.getAttribute('data-fk') : null;
    const metrics = computeMetrics(state.predictions);
    const rows = visibleSamples(state);
    const active = getSample(state.activeSampleId) || SAMPLES[0];
    const activePred = state.predictions[active.id];

    const metricCard = (label, value, sub) =>
      h(
        'div',
        { class: 'metric' },
        h('span', { class: 'metric-label', text: label }),
        h('strong', { class: 'metric-value', text: value }),
        h('span', { class: 'metric-sub', text: sub })
      );

    const header = h(
      'header',
      { class: 'app-hero' },
      h(
        'div',
        { class: 'hero-copy' },
        h('p', { class: 'eyebrow', text: '植鉴 · 病害评测' }),
        h('h1', { text: '复核六份植物样例' }),
        h('p', { class: 'lede', text: '查看误判、修改预测，再对照下方的混淆矩阵。插图和预测仅作演示，不代表模型实测。' })
      ),
      h('div', { class: 'hero-note' }, h('span', { class: 'dot' }), h('span', { text: '三种植物 · 四类标签' }))
    );

    const metricsBar = h(
      'section',
      { class: 'lens-metrics-bar panel', 'aria-label': '评测指标' },
      h(
        'div',
        { class: 'metric-grid' },
        metricCard('准确率', pct(metrics.accuracy), `正确 ${metrics.correct} / ${metrics.total}`),
        metricCard('四类宏平均 F1', fixed3(metrics.macroF1), `宏精确率 ${fixed3(metrics.macroPrecision)} · 宏召回率 ${fixed3(metrics.macroRecall)}`),
        metricCard('误判数量', String(metrics.errors), metrics.errors === 0 ? '全部样例已对齐' : '可逐个修正预测标签')
      ),
      h(
        'div',
        { class: 'metrics-actions' },
        h(
          'button',
          {
            type: 'button',
            class: `btn ghost ${state.onlyErrors ? 'is-active' : ''}`,
            'aria-pressed': state.onlyErrors ? 'true' : 'false',
            'data-fk': 'toggle-errors',
            text: state.onlyErrors ? `仅看误判 已开启 (${metrics.errors})` : `仅看误判 (${metrics.errors})`,
            onClick: () => {
              state = setOnlyErrors(state, !state.onlyErrors);
              if (state.onlyErrors) {
                const nextRows = visibleSamples(state);
                if (nextRows.length && !nextRows.some((item) => item.id === state.activeSampleId)) {
                  state = setActiveSample(state, nextRows[0].id);
                }
              }
              status = state.onlyErrors ? '已筛选只显示示例预测与参考标注不一致的样例' : '已显示全部六个样例';
              render();
            }
          }
        ),
        h('button', {
          type: 'button',
          class: 'btn primary',
          'data-fk': 'export-csv',
          onClick: () => {
            downloadText('zhijian-eval.csv', buildCsv(state.predictions), 'text/csv;charset=utf-8');
            status = '已导出 UTF-8 BOM CSV，包含六个样例及不确定性说明';
            render();
          }
        }, h('span', { svg: ICONS.download }), '导出 CSV')
      )
    );

    const sampleCards = rows.length
      ? h(
          'div',
          { class: 'sample-grid' },
          rows.map((sample) => {
            const pred = state.predictions[sample.id];
            const correct = pred === sample.reference;
            return h(
              'article',
              { class: `sample-card ${sample.id === state.activeSampleId ? 'is-active' : ''} ${correct ? 'is-correct' : 'is-wrong'}` },
              h(
                'button',
                {
                  type: 'button',
                  class: 'sample-open',
                  'aria-pressed': sample.id === state.activeSampleId ? 'true' : 'false',
                  'data-fk': `sample-open-${sample.id}`,
                  onClick: () => {
                    state = setActiveSample(state, sample.id);
                    status = '';
                    render();
                  }
                },
                h('span', { class: 'sample-art-wrap', svg: sampleSvg(sample.art) }),
                h(
                  'span',
                  { class: 'sample-card-title' },
                  h('strong', { text: sample.name }),
                  h('small', { text: sample.imageUncertainty })
                )
              ),
              h(
                'div',
                { class: 'sample-tags' },
                h('span', { class: 'tag tag-ref', text: `参考标注 ${sample.reference}` }),
                h('span', { class: `tag ${correct ? 'tag-ok' : 'tag-wrong'}`, text: correct ? '预测一致' : '预测误判' })
              ),
              h(
                'label',
                { class: 'pred-select-label', for: `pred-${sample.id}` },
                h('span', { class: 'micro', text: '示例预测' }),
                h(
                  'select',
                  {
                    id: `pred-${sample.id}`,
                    class: 'pred-select',
                    'data-fk': `sample-pred-${sample.id}`,
                    onChange: (event) => {
                      state = setPrediction(state, sample.id, event.target.value);
                      status = `${sample.name} 的示例预测已改为 ${event.target.value}，指标已重算`;
                      render();
                    }
                  },
                  LABELS.map((label) => h('option', { value: label, selected: label === pred, text: label }))
                )
              )
            );
          })
        )
      : h(
          'div',
          { class: 'empty-state' },
          h('p', { class: 'empty-note', text: '当前没有误判样例，六个样例的示例预测都与参考标注一致。' }),
          h('button', {
            type: 'button',
            class: 'btn small',
            'data-fk': 'show-all-from-empty',
            text: '显示全部样例',
            onClick: () => {
              state = setOnlyErrors(state, false);
              status = '已显示全部六个样例';
              render();
            }
          })
        );

    const samplesPanel = h(
      'section',
      { class: 'panel lens-samples' },
      h(
        'div',
        { class: 'section-head' },
        h('div', {}, h('p', { class: 'eyebrow', text: '评测样例' }), h('h2', { text: state.onlyErrors ? `仅看误判 ${rows.length} / ${SAMPLES.length}` : `全部样例 ${SAMPLES.length} 条` })),
        h('p', { class: 'micro', text: '参考标注来自示例集，示例预测可修改' })
      ),
      sampleCards
    );

    const activeCorrect = activePred === active.reference;
    const detailPanel = h(
      'aside',
      { class: 'panel lens-detail', 'aria-label': '当前样例详情' },
      h(
        'div',
        { class: 'section-head' },
        h('div', {}, h('p', { class: 'eyebrow', text: '当前样例' }), h('h2', { text: active.name })),
        h('span', { class: `badge ${activeCorrect ? 'badge-done' : 'badge-warn'}`, text: activeCorrect ? '示例预测一致' : '示例预测误判' })
      ),
      h('div', { class: 'detail-art', svg: sampleSvg(active.art) }),
      h(
        'dl',
        { class: 'compare-list' },
        h('div', { class: 'compare-row ref' }, h('dt', { text: '参考标注' }), h('dd', { text: active.reference })),
        h('div', { class: 'compare-row pred' }, h('dt', { text: '示例预测' }), h('dd', { text: activePred }))
      ),
      h(
        'div',
        { class: 'quick-pred' },
        h('span', { class: 'field-label', text: '修改示例预测' }),
        h(
          'div',
          { class: 'chip-row', role: 'group', 'aria-label': '修改当前样例的示例预测' },
          LABELS.map((label) =>
            h('button', {
              type: 'button',
              class: `chip ${activePred === label ? 'is-active' : ''}`,
              'aria-pressed': activePred === label ? 'true' : 'false',
              'data-fk': `detail-pred-${label}`,
              text: label,
              onClick: () => {
                state = setPrediction(state, active.id, label);
                status = `${active.name} 的示例预测已改为 ${label}，指标已重算`;
                render();
              }
            })
          )
        )
      ),
      h(
        'div',
        { class: 'uncertainty-box' },
        h('h3', { text: '不确定性标注' }),
        h('p', { class: 'uncertainty-row' }, h('span', { class: 'u-key', text: '图片' }), h('span', { text: active.imageUncertainty })),
        h('p', { class: 'uncertainty-row' }, h('span', { class: 'u-key', text: '环境' }), h('span', { text: active.envUncertainty }))
      ),
      h('p', { class: 'micro detail-note', text: '插画为示例示意图，不是真实照片。预测标签仅演示评测计算，不冒充模型实测。' })
    );

    const perClassPanel = h(
      'section',
      { class: 'panel class-panel' },
      h(
        'div',
        { class: 'section-head' },
        h('h2', { text: '四类 F1 明细' }),
        h('p', { class: 'micro', text: '精确率、召回率与 F1 的零分母按 0 计' })
      ),
      h(
        'ul',
        { class: 'class-list' },
        metrics.perClass.map((item) =>
          h(
            'li',
            { class: 'class-item' },
            h(
              'div',
              { class: 'class-row' },
              h('strong', { text: item.label }),
              h('span', { class: 'class-f1', text: `F1 ${fixed3(item.f1)}` })
            ),
            h(
              'div',
              { class: 'f1-track', role: 'img', 'aria-label': `${item.label} F1 ${fixed3(item.f1)}` },
              h('span', { class: 'f1-fill', style: `width: ${(item.f1 * 100).toFixed(1)}%` })
            ),
            h(
              'div',
              { class: 'class-meta' },
              h('span', { text: `精确率 ${fixed3(item.precision)}` }),
              h('span', { text: `召回率 ${fixed3(item.recall)}` }),
              h('span', { text: `TP ${item.tp} FP ${item.fp} FN ${item.fn}` })
            )
          )
        )
      )
    );

    const matrixPanel = h(
      'section',
      { class: 'panel matrix-panel' },
      h(
        'div',
        { class: 'section-head' },
        h('h2', { text: '混淆矩阵' }),
        h('p', { class: 'micro', text: '每行是参考标注，每列是示例预测' })
      ),
      h(
        'div',
        { class: 'matrix-scroll' },
        h(
          'table',
          { class: 'confusion-table' },
          h(
            'thead',
            {},
            h('tr', {}, h('th', { scope: 'col', text: '参考 \\ 预测' }), LABELS.map((label) => h('th', { scope: 'col', text: label })))
          ),
          h(
            'tbody',
            {},
            metrics.matrix.map((row, rowIndex) =>
              h(
                'tr',
                {},
                h('th', { scope: 'row', text: LABELS[rowIndex] }),
                row.map((value, colIndex) =>
                  h('td', {
                    class: rowIndex === colIndex ? 'is-diagonal' : value > 0 ? 'is-off' : 'is-zero',
                    text: String(value)
                  })
                )
              )
            )
          )
        )
      ),
      h('p', { class: 'micro matrix-note', text: '对角线上为预测一致的样例，非对角线显示误判流向。' })
    );

    setChildren(
      root,
      h(
        'div',
        { class: 'app-shell lens-app' },
        header,
        metricsBar,
        h('div', { class: 'lens-layout' }, samplesPanel, detailPanel),
        h('div', { class: 'lens-bottom' }, perClassPanel, matrixPanel),
        h('p', { class: 'status-line wide', role: 'status', text: status || '修改任意样例的示例预测，准确率、宏平均 F1、四类明细与混淆矩阵会同步更新。' })
      )
    );

    if (focusKey) {
      const target = root.querySelector(`[data-fk="${focusKey}"]`);
      if (target) target.focus({ preventScroll: true });
    }
  }

  render();
  return {
    reset() {
      state = resetLens();
      status = '已恢复植鉴的示例初始状态，预测回到 4 / 6';
      render();
    },
    destroy() {}
  };
}
