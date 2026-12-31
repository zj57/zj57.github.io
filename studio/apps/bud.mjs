import {
  PLANTS,
  SYMPTOMS,
  SOILS,
  LIGHTS,
  createInitialState,
  resetBud,
  setActivePlant,
  setObservation,
  getAdvice,
  saveAssessment,
  getTask,
  addTask,
  completeTask,
  reopenTask,
  removeTask,
  summarizeObservation,
  getPlant
} from '../logic/bud.mjs';
import { plantSvg } from '../art/plants.mjs';
import { h, setChildren, todayISO } from '../ui.mjs';

function chipGroup(title, list, current, key, onPick) {
  return h(
    'div',
    { class: 'field-group' },
    h('div', { class: 'field-head' }, h('span', { class: 'field-label', text: title })),
    h(
      'div',
      { class: 'chip-row', role: 'group', 'aria-label': title },
      list.map((item) =>
        h('button', {
          type: 'button',
          class: `chip ${current === item.id ? 'is-active' : ''}`,
          'aria-pressed': current === item.id ? 'true' : 'false',
          'data-fk': `obs-${key}-${item.id}`,
          text: item.label,
          onClick: () => onPick(key, item.id)
        })
      )
    )
  );
}

export function mount(root) {
  let state = createInitialState({ today: todayISO() });
  let status = '';

  function render() {
    const activeEl = document.activeElement;
    const focusKey = activeEl && root.contains(activeEl) ? activeEl.getAttribute('data-fk') : null;
    const plant = getPlant(state.activePlant);
    const entry = state.plants[state.activePlant];
    const advice = getAdvice(state, state.activePlant);
    const task = getTask(state, state.activePlant);
    const archive = entry.archive;

    const picker = h(
      'div',
      { class: 'bud-picker', role: 'group', 'aria-label': '切换盆栽' },
      PLANTS.map((item) =>
        h(
          'button',
          {
            type: 'button',
            class: `plant-tab ${item.id === state.activePlant ? 'is-active' : ''}`,
            'aria-pressed': item.id === state.activePlant ? 'true' : 'false',
            'data-fk': `plant-${item.id}`,
            onClick: () => {
              state = setActivePlant(state, item.id);
              status = '';
              render();
            }
          },
          h('span', { class: 'plant-thumb', svg: plantSvg(item.id) }),
          h(
            'span',
            { class: 'plant-tab-text' },
            h('strong', { text: item.name }),
            h('small', { text: item.latin })
          )
        )
      )
    );

    const taskBox = h(
      'div',
      { class: `task-box ${task ? (task.done ? 'is-done' : 'is-open') : ''}` },
      h(
        'div',
        { class: 'task-copy' },
        h('span', { class: 'micro', text: '今日养护任务' }),
        task
          ? h(
              'div',
              {},
              h('strong', { class: 'task-title', text: task.title }),
              h('span', { class: `badge ${task.done ? 'badge-done' : 'badge-wait'}`, text: task.done ? '已完成' : '待完成' })
            )
          : h('p', { class: 'task-empty', text: '今天还没有为这盆植物加入养护任务。' })
      ),
      task
        ? h(
            'div',
            { class: 'task-actions' },
            task.done
              ? h('button', {
                  type: 'button',
                  class: 'btn small',
                  'data-fk': 'task-reopen',
                  text: '撤销完成',
                  onClick: () => {
                    const result = reopenTask(state, state.activePlant);
                    state = result.state;
                    status = result.ok ? '已撤销完成状态' : '没有可撤销的任务';
                    render();
                  }
                })
              : h('button', {
                  type: 'button',
                  class: 'btn small primary',
                  'data-fk': 'task-complete',
                  text: '完成任务',
                  onClick: () => {
                    const result = completeTask(state, state.activePlant);
                    state = result.state;
                    status = result.ok ? '今日养护任务已完成' : '请先加入今日任务';
                    render();
                  }
                }),
            h('button', {
              type: 'button',
              class: 'btn small subtle',
              'data-fk': 'task-remove',
              text: '撤销任务',
              onClick: () => {
                const result = removeTask(state, state.activePlant);
                state = result.state;
                status = result.ok ? '已移除今日养护任务' : '没有可移除的任务';
                render();
              }
            })
          )
        : null
    );

    const plantStage = h(
      'section',
      { class: 'bud-stage', 'aria-label': `${plant.name}盆栽展示` },
      h(
        'div',
        { class: 'plant-card-head' },
        h(
          'div',
          {},
          h('p', { class: 'eyebrow', text: `${plant.name} · ${plant.latin}` }),
          h('h2', { class: 'plant-name', text: plant.name }),
          h('p', { class: 'plant-tagline', text: plant.tagline })
        ),
        h('span', { class: 'badge badge-soft', text: `档案 ${archive.length} 条` })
      ),
      h('div', { class: 'plant-frame', svg: plantSvg(plant.id) }),
      picker,
      taskBox
    );

    const controls = h(
      'section',
      { class: 'bud-controls', 'aria-label': '观察条件选择' },
      h(
        'div',
        { class: 'section-head' },
        h('h2', { text: '观察条件' }),
        h('p', { class: 'micro', text: '按今天看到的情况选择三项' })
      ),
      chipGroup('观察症状', SYMPTOMS, entry.draft.symptom, 'symptom', (key, value) => {
        state = setObservation(state, state.activePlant, key, value);
        status = '';
        render();
      }),
      chipGroup('土壤情况', SOILS, entry.draft.soil, 'soil', (key, value) => {
        state = setObservation(state, state.activePlant, key, value);
        status = '';
        render();
      }),
      chipGroup('光线条件', LIGHTS, entry.draft.light, 'light', (key, value) => {
        state = setObservation(state, state.activePlant, key, value);
        status = '';
        render();
      }),
      h(
        'div',
        { class: 'bud-actions' },
        h('button', {
          type: 'button',
          class: 'btn primary',
          'data-fk': 'save-archive',
          text: '保存到档案',
          onClick: () => {
            const result = saveAssessment(state, state.activePlant);
            state = result.state;
            status = result.duplicate ? '相同观察组合已在今日档案中，无需重复保存' : `已保存到${plant.name}的档案`;
            render();
          }
        }),
        h('button', {
          type: 'button',
          class: 'btn ghost',
          'data-fk': 'add-task',
          text: task ? '已加入今日任务' : '加入今日养护',
          disabled: Boolean(task),
          onClick: () => {
            const result = addTask(state, state.activePlant);
            state = result.state;
            status = result.duplicate ? '今天已有这盆植物的养护任务' : '已加入今日养护任务';
            render();
          }
        })
      ),
      h('p', { class: 'status-line', role: 'status', text: status || '所有建议由本地规则推导，仅作养护参考。' })
    );

    const advicePanel = h(
      'section',
      { class: 'panel advice-panel' },
      h(
        'div',
        { class: 'section-head' },
        h('h2', { text: '养护建议与依据' }),
        h('p', { class: 'micro', text: `规则示例 · ${plant.name} · ${summarizeObservation(entry.draft)}` })
      ),
      h(
        'ol',
        { class: 'advice-list' },
        advice.advice.map((item, index) =>
          h(
            'li',
            { class: 'advice-item' },
            h('span', { class: 'advice-index', text: String(index + 1).padStart(2, '0') }),
            h(
              'div',
              { class: 'advice-body' },
              h('h3', { text: item.title }),
              h('p', { text: item.detail }),
              h('p', { class: 'basis', text: item.basis })
            )
          )
        )
      )
    );

    const archivePanel = h(
      'section',
      { class: 'panel archive-panel' },
      h(
        'div',
        { class: 'section-head' },
        h('h2', { text: '观察档案' }),
        h('p', { class: 'micro', text: `${plant.name} · 今日已保存 ${archive.length} 条` })
      ),
      archive.length
        ? h(
            'ul',
            { class: 'archive-list' },
            archive
              .slice()
              .reverse()
              .map((item) =>
                h(
                  'li',
                  { class: 'archive-item' },
                  h(
                    'div',
                    { class: 'archive-meta' },
                    h('strong', { text: summarizeObservation(item.obs) }),
                    h('span', { class: 'micro', text: `${item.day} · 记录 ${item.id}` })
                  ),
                  h('p', { class: 'archive-basis', text: item.advice[0].basis })
                )
              )
          )
        : h('p', { class: 'empty-note', text: '还没有保存记录。选好观察条件后点保存到档案，记录会按盆栽独立保留。' })
    );

    setChildren(
      root,
      h(
        'div',
        { class: 'app-shell bud-app' },
        h(
          'header',
          { class: 'app-hero' },
          h(
            'div',
            { class: 'hero-copy' },
            h('p', { class: 'eyebrow', text: '新芽 · 植物养护' }),
            h('h1', { text: '看懂叶片，再决定怎么养' }),
            h('p', { class: 'lede', text: '选一盆植物，记录叶片、盆土和光线的变化。养护建议会随条件更新。' })
          ),
          h('div', { class: 'hero-note' }, h('span', { class: 'dot' }), h('span', { text: '规则示例 · 三份独立档案' }))
        ),
        h('div', { class: 'bud-grid' }, plantStage, controls),
        h('div', { class: 'bud-lower' }, advicePanel, archivePanel)
      )
    );

    if (focusKey) {
      const target = root.querySelector(`[data-fk="${focusKey}"]`);
      if (target && !target.disabled) target.focus({ preventScroll: true });
    }
  }

  render();
  return {
    reset() {
      state = resetBud({ today: todayISO() });
      status = '已恢复新芽的示例初始状态';
      render();
    },
    destroy() {}
  };
}
