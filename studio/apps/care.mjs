import {
  SAMPLE_DAYS,
  TODAY_INDEX,
  TASKS,
  LUNCH_OPTIONS,
  PLAN_REVIEW,
  TOTAL_TASKS,
  createInitialState,
  resetCare,
  dayProgress,
  setSelectedDay,
  toggleTask,
  submitLunch,
  cancelLunch,
  trendData,
  getLunchOption
} from '../logic/care.mjs';
import { h, setChildren } from '../ui.mjs';

function ringSvg(progress) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress.ratio);
  return `<svg class="ring-svg" viewBox="0 0 140 140" role="img" aria-label="完成 ${progress.done} / ${progress.total}">
    <circle cx="70" cy="70" r="${radius}" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="12"/>
    <circle cx="70" cy="70" r="${radius}" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round"
      stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 70 70)"/>
  </svg>`;
}

function trendSvg(trend) {
  const width = 360;
  const height = 164;
  const padX = 16;
  const base = 122;
  const plotH = 86;
  const step = (width - padX * 2) / trend.length;
  const barW = 26;
  const bars = trend
    .map((item) => {
      const x = padX + item.index * step + (step - barW) / 2;
      const barH = Math.max(4, (item.done / item.total) * plotH);
      const y = base - barH;
      const fill = item.selected ? '#8fe3d0' : item.isToday ? '#5fa8c7' : '#33506a';
      const textFill = item.selected ? '#f4fbff' : '#a9bccd';
      const todayMark = item.isToday
        ? `<circle cx="${(x + barW / 2).toFixed(1)}" cy="${base + 22}" r="2.6" fill="#8fe3d0"/>`
        : '';
      return `<g>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${barH.toFixed(1)}" rx="6" fill="${fill}"/>
        <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 7).toFixed(1)}" text-anchor="middle" font-size="11" fill="${textFill}">${item.done}</text>
        <text x="${(x + barW / 2).toFixed(1)}" y="${base + 18}" text-anchor="middle" font-size="10.5" fill="${item.selected ? '#8fe3d0' : '#8fa3b5'}">${item.weekday}</text>
        ${todayMark}
      </g>`;
    })
    .join('');
  return `<svg class="trend-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="七日完成趋势">
    <line x1="${padX}" y1="${base}" x2="${width - padX}" y2="${base}" stroke="rgba(255,255,255,.14)" stroke-width="1"/>
    <line x1="${padX}" y1="${base - plotH}" x2="${width - padX}" y2="${base - plotH}" stroke="rgba(255,255,255,.07)" stroke-width="1" stroke-dasharray="4 5"/>
    ${bars}
  </svg>`;
}

export function mount(root) {
  let state = createInitialState();
  let status = '';
  const lunchDrafts = {};
  let focusAfter = null;

  function draftFor(day) {
    if (!lunchDrafts[day.date]) lunchDrafts[day.date] = { optionId: '', note: '' };
    return lunchDrafts[day.date];
  }

  function render() {
    const activeEl = document.activeElement;
    const focusKey = activeEl && root.contains(activeEl) ? activeEl.getAttribute('data-fk') : null;
    const day = state.days[state.selectedDay];
    const progress = dayProgress(day);
    const trend = trendData(state);
    const draft = draftFor(day);
    const selectedLabel = state.selectedDay === TODAY_INDEX ? '今天' : `${day.date} ${day.weekday}`;

    const dateStrip = h(
      'div',
      { class: 'date-strip', role: 'group', 'aria-label': '切换示例日期' },
      SAMPLE_DAYS.map((sampleDay, index) => {
        const active = index === state.selectedDay;
        const item = state.days[index];
        const itemProgress = dayProgress(item);
        return h(
          'button',
          {
            type: 'button',
            class: `date-chip ${active ? 'is-active' : ''}`,
            'aria-pressed': active ? 'true' : 'false',
            'data-fk': `day-${index}`,
            onClick: () => {
              state = setSelectedDay(state, index);
              status = '';
              render();
            }
          },
          h('span', { class: 'date-weekday', text: sampleDay.weekday }),
          h('span', { class: 'date-num', text: sampleDay.date.slice(5) }),
          h('span', { class: 'date-count', text: `${itemProgress.done}/${TOTAL_TASKS}` })
        );
      })
    );

    const ringPanel = h(
      'section',
      { class: 'panel care-progress' },
      h(
        'div',
        { class: 'section-head' },
        h('div', {}, h('p', { class: 'eyebrow', text: '今日任务' }), h('h2', { text: selectedLabel })),
        h('span', { class: `badge ${progress.done === TOTAL_TASKS ? 'badge-done' : 'badge-soft'}`, text: progress.done === TOTAL_TASKS ? '全部完成' : `剩余 ${progress.remaining} 项` })
      ),
      h(
        'div',
        { class: 'ring-layout' },
        h(
          'div',
          { class: 'ring-wrap' },
          h('div', { class: 'ring-art', svg: ringSvg(progress) }),
          h(
            'div',
            { class: 'ring-center' },
            h('strong', { text: `${progress.done} / ${progress.total}` }),
            h('span', { text: `${Math.round(progress.ratio * 100)}%` })
          )
        ),
        h(
          'div',
          { class: 'ring-copy' },
          h('p', { class: 'ring-lead', text: progress.done === TOTAL_TASKS ? '示例计划已全部完成' : `还差 ${progress.remaining} 项完成今日示例计划` }),
          h('p', { class: 'micro', text: '午餐提交或取消会同步更新任务环、任务列表与七日趋势。' }),
          h(
            'ul',
            { class: 'task-list' },
            TASKS.map((task) => {
              const done = Boolean(day.tasks[task.id]);
              const isLunch = task.id === 'lunch';
              return h(
                'li',
                { class: `task-row ${done ? 'is-done' : ''}` },
                h('button', {
                  type: 'button',
                  class: 'task-toggle',
                  'aria-pressed': done ? 'true' : 'false',
                  'data-fk': `task-${task.id}`,
                  onClick: () => {
                    if (isLunch) {
                      status = '请在下方的午餐打卡区选择记录并提交';
                      focusAfter = 'lunch-first';
                      render();
                      return;
                    }
                    const result = toggleTask(state, state.selectedDay, task.id);
                    state = result.state;
                    status = result.ok ? '任务状态已更新，趋势图同步变化' : '该任务请通过午餐打卡完成';
                    render();
                  }
                },
                h('span', { class: `check-dot ${done ? 'is-on' : ''}`, 'aria-hidden': 'true' }),
                h('span', { class: 'task-text' }, h('strong', { text: task.title }), h('small', { text: task.detail })),
                h('span', { class: 'task-state', text: isLunch ? (done ? '已打卡' : '去打卡') : done ? '已完成' : '待完成' })
              )
            );
            })
          )
        )
      )
    );

    const planPanel = h(
      'section',
      { class: 'panel care-plan' },
      h(
        'div',
        { class: 'section-head' },
        h('div', {}, h('p', { class: 'eyebrow', text: '经人工审核的示例方案' }), h('h2', { text: PLAN_REVIEW.title })),
        h('span', { class: 'badge badge-review', text: '已人工审核' })
      ),
      h('p', { class: 'plan-note', text: PLAN_REVIEW.note }),
      h(
        'ol',
        { class: 'plan-list' },
        TASKS.map((task, index) => {
          const done = Boolean(day.tasks[task.id]);
          return h(
            'li',
            { class: `plan-item ${done ? 'is-done' : ''}` },
            h('span', { class: 'plan-index', text: String(index + 1).padStart(2, '0') }),
            h(
              'div',
              { class: 'plan-body' },
              h('div', { class: 'plan-title-row' }, h('strong', { text: task.title }), h('span', { class: `plan-status ${done ? 'ok' : ''}`, text: done ? '已完成' : '未完成' })),
              h('p', { class: 'micro', text: task.planNote }),
              h('p', { class: 'plan-detail', text: task.detail })
            )
          );
        })
      ),
      h('p', { class: 'plan-reviewer', text: `${PLAN_REVIEW.reviewer} · 仅演示交互，不含医学建议` })
    );

    const lunchPanel = h(
      'section',
      { class: 'panel care-lunch' },
      h(
        'div',
        { class: 'section-head' },
        h('div', {}, h('p', { class: 'eyebrow', text: '午餐打卡' }), h('h2', { text: day.lunch ? '今日午餐已记录' : '选择今日午餐记录' })),
        h('span', { class: `badge ${day.lunch ? 'badge-done' : 'badge-soft'}`, text: day.lunch ? '已打卡' : '未打卡' })
      ),
      h('p', { class: 'micro', text: '只演示选择与提交，不采集身体数据，不做营养或用药判断。' }),
      day.lunch
        ? h(
            'div',
            { class: 'lunch-record' },
            h(
              'div',
              { class: 'lunch-record-main' },
              h('span', { class: 'lunch-badge-dot', 'aria-hidden': 'true' }),
              h(
                'div',
                {},
                h('strong', { text: getLunchOption(day.lunch.optionId)?.label || '示例午餐' }),
                h('p', { class: 'micro', text: day.lunch.note ? `备注 ${day.lunch.note}` : '未填写备注' })
              )
            ),
            h('button', {
              type: 'button',
              class: 'btn small subtle',
              'data-fk': 'cancel-lunch',
              text: '取消打卡',
              onClick: () => {
                const result = cancelLunch(state, state.selectedDay);
                state = result.state;
                status = '已取消午餐打卡，进度与趋势已回退';
                render();
              }
            })
          )
        : h(
            'div',
            { class: 'lunch-form' },
            h(
              'div',
              { class: 'lunch-options', role: 'group', 'aria-label': '选择午餐记录' },
              LUNCH_OPTIONS.map((option, index) =>
                h('button', {
                  type: 'button',
                  class: `lunch-option ${draft.optionId === option.id ? 'is-active' : ''}`,
                  'aria-pressed': draft.optionId === option.id ? 'true' : 'false',
                  'data-fk': index === 0 ? 'lunch-first' : `lunch-opt-${option.id}`,
                  text: option.label,
                  onClick: () => {
                    draft.optionId = option.id;
                    status = '';
                    render();
                  }
                })
              )
            ),
            h('label', { class: 'note-label', for: 'lunch-note' }, '可选备注'),
            h('textarea', {
              id: 'lunch-note',
              class: 'text-input lunch-note',
              rows: '2',
              maxlength: '80',
              placeholder: '例如 自带便当，只作为当前页文本记录',
              'data-fk': 'lunch-note',
              value: draft.note,
              onInput: (event) => {
                draft.note = event.target.value.slice(0, 80);
              }
            }),
            h(
              'div',
              { class: 'lunch-actions' },
              h('button', {
                type: 'button',
                class: 'btn primary',
                'data-fk': 'submit-lunch',
                text: '提交午餐打卡',
                onClick: () => {
                  const result = submitLunch(state, state.selectedDay, draft);
                  if (!result.ok) {
                    status = '请先选择一份午餐记录再提交';
                    render();
                    return;
                  }
                  state = result.state;
                  status = result.updated ? '午餐打卡已更新，进度与趋势保持同步' : '午餐打卡已提交，今日进度更新为 3 / 5';
                  lunchDrafts[day.date] = { optionId: '', note: '' };
                  render();
                }
              }),
              h('span', { class: 'micro', text: `提交后本日完成变为 ${progress.done + (day.tasks.lunch ? 0 : 1)} / ${TOTAL_TASKS}` })
            )
          )
    );

    const selectedTrend = trend[state.selectedDay];
    const trendPanel = h(
      'section',
      { class: 'panel care-trend' },
      h(
        'div',
        { class: 'section-head' },
        h('div', {}, h('p', { class: 'eyebrow', text: '七日趋势' }), h('h2', { text: '示例周完成情况' })),
        h('span', { class: 'badge badge-soft', text: `选中 ${selectedTrend.weekday} ${selectedTrend.done}/${selectedTrend.total}` })
      ),
      h('p', { class: 'micro', text: '柱高表示当日完成任务数，选中的日期高亮，圆点标记今天。' }),
      h('div', { class: 'trend-wrap', svg: trendSvg(trend) }),
      h(
        'div',
        { class: 'trend-legend' },
        h('span', {}, h('i', { class: 'legend-swatch selected' }), '选中日期'),
        h('span', {}, h('i', { class: 'legend-swatch today' }), '今天'),
        h('span', {}, h('i', { class: 'legend-swatch normal' }), '其他日期')
      )
    );

    setChildren(
      root,
      h(
        'div',
        { class: 'app-shell care-app' },
        h(
          'header',
          { class: 'app-hero' },
          h(
            'div',
            { class: 'hero-copy' },
            h('p', { class: 'eyebrow', text: '轻记 · 慢病管理' }),
            h('h1', { text: '今天的计划，一眼看清' }),
            h('p', { class: 'lede', text: '点选任务或记录午餐，查看本周的完成情况。计划和数据均为虚构示例，不提供医疗建议。' })
          ),
          h('div', { class: 'hero-note' }, h('span', { class: 'dot' }), h('span', { text: '本周计划 · 示例数据' }))
        ),
        dateStrip,
        h('div', { class: 'care-grid' }, ringPanel, planPanel, lunchPanel, trendPanel),
        h('p', { class: 'status-line wide', role: 'status', text: status || '所有日期与任务均为虚构示例，切换日期可回看各日完成情况。' })
      )
    );

    if (focusAfter) {
      const nextTarget = root.querySelector(`[data-fk="${focusAfter}"]`);
      if (nextTarget) {
        nextTarget.focus({ preventScroll: true });
        if (typeof nextTarget.scrollIntoView === 'function') nextTarget.scrollIntoView({ block: 'nearest' });
      }
      focusAfter = null;
    } else if (focusKey) {
      const target = root.querySelector(`[data-fk="${focusKey}"]`);
      if (target) target.focus({ preventScroll: true });
    }
  }

  render();
  return {
    reset() {
      state = resetCare();
      for (const key of Object.keys(lunchDrafts)) delete lunchDrafts[key];
      status = '已恢复轻记的示例初始状态';
      render();
    },
    destroy() {}
  };
}
