import {
  ROLES,
  STATUSES,
  ACTION_ORDER,
  TRANSITIONS,
  createInitialState,
  resetDesk,
  setRole,
  setActiveTicket,
  getTicket,
  allowedActions,
  submitTicket,
  draftResolution,
  applyAction,
  statusLabel,
  roleLabel
} from '../logic/desk.mjs';
import { h, setChildren } from '../ui.mjs';

const ERROR_TEXT = {
  role: '当前角色没有该操作权限',
  status: '当前工单状态不允许该操作',
  'resolution-blank': '请先填写处理结果再提交验收',
  'reason-blank': '退回时必须填写原因',
  blank: '请完整填写标题、设备、位置与故障描述',
  duplicate: '已有相同设备与标题的未结工单，不能重复提交',
  'missing-ticket': '找不到该工单',
  'unknown-action': '未知操作'
};

export function mount(root) {
  let state = createInitialState();
  let status = '';
  let showNewForm = false;
  const newDraft = { title: '', equipment: '', location: '', description: '' };
  const returnDrafts = {};

  function errorText(reason) {
    return ERROR_TEXT[reason] || '操作未完成，请检查输入与当前状态';
  }

  function bindInput(key) {
    return (event) => {
      newDraft[key] = event.target.value;
    };
  }

  function render() {
    const activeEl = document.activeElement;
    const focusKey = activeEl && root.contains(activeEl) ? activeEl.getAttribute('data-fk') : null;
    const ticket = getTicket(state);
    const actions = ticket ? allowedActions(state.role, ticket.status) : [];
    const role = state.role;

    const roleSwitch = h(
      'div',
      { class: 'role-switch', role: 'group', 'aria-label': '切换角色' },
      ROLES.map((item) =>
        h('button', {
          type: 'button',
          class: `role-btn ${role === item.id ? 'is-active' : ''}`,
          'aria-pressed': role === item.id ? 'true' : 'false',
          'data-fk': `role-${item.id}`,
          onClick: () => {
            const result = setRole(state, item.id);
            state = result.state;
            status = `当前角色已切换为 ${roleLabel(item.id)}`;
            render();
          }
        }, h('strong', { text: item.label }), h('small', { text: item.desc }))
      )
    );

    const newForm = showNewForm && role === 'employee'
      ? h(
          'form',
          {
            class: 'new-ticket-form',
            onSubmit: (event) => {
              event.preventDefault();
              const result = submitTicket(state, newDraft);
              if (!result.ok) {
                status = errorText(result.reason);
                render();
                return;
              }
              state = result.state;
              newDraft.title = '';
              newDraft.equipment = '';
              newDraft.location = '';
              newDraft.description = '';
              showNewForm = false;
              status = `已提交新报修 ${result.ticket.id}，状态为待接单`;
              render();
            }
          },
          h('h3', { text: '新建报修' }),
          h('label', { class: 'field-label', for: 'nt-title' }, '故障标题'),
          h('input', {
            id: 'nt-title',
            class: 'text-input',
            type: 'text',
            maxlength: '40',
            placeholder: '例如 茶水间饮水机漏水',
            value: newDraft.title,
            'data-fk': 'nt-title',
            onInput: bindInput('title')
          }),
          h('label', { class: 'field-label', for: 'nt-equipment' }, '设备名称'),
          h('input', {
            id: 'nt-equipment',
            class: 'text-input',
            type: 'text',
            maxlength: '30',
            placeholder: '例如 饮水机',
            value: newDraft.equipment,
            'data-fk': 'nt-equipment',
            onInput: bindInput('equipment')
          }),
          h('label', { class: 'field-label', for: 'nt-location' }, '所在位置'),
          h('input', {
            id: 'nt-location',
            class: 'text-input',
            type: 'text',
            maxlength: '30',
            placeholder: '例如 二层茶水间',
            value: newDraft.location,
            'data-fk': 'nt-location',
            onInput: bindInput('location')
          }),
          h('label', { class: 'field-label', for: 'nt-desc' }, '故障描述'),
          h('textarea', {
            id: 'nt-desc',
            class: 'text-input',
            rows: '2',
            maxlength: '160',
            placeholder: '描述看到的现象，不需要填写个人信息',
            value: newDraft.description,
            'data-fk': 'nt-desc',
            onInput: bindInput('description')
          }),
          h(
            'div',
            { class: 'form-actions' },
            h('button', { type: 'submit', class: 'btn primary small', 'data-fk': 'submit-ticket', text: '提交报修' }),
            h('button', {
              type: 'button',
              class: 'btn subtle small',
              'data-fk': 'cancel-new',
              text: '收起',
              onClick: () => {
                showNewForm = false;
                render();
              }
            })
          )
        )
      : role === 'employee'
        ? h(
            'button',
            {
              type: 'button',
              class: 'btn ghost full',
              'data-fk': 'open-new-form',
              text: '新建报修',
              onClick: () => {
                showNewForm = true;
                status = '';
                render();
              }
            }
          )
        : h('p', { class: 'micro side-hint', text: '切换到员工角色可提交新的报修工单' });

    const ticketList = h(
      'div',
      { class: 'ticket-list', role: 'group', 'aria-label': '工单列表' },
      state.tickets.map((item) =>
        h(
          'button',
          {
            type: 'button',
            class: `ticket-card ${item.id === state.activeTicketId ? 'is-active' : ''}`,
            'aria-pressed': item.id === state.activeTicketId ? 'true' : 'false',
            'data-fk': `ticket-${item.id}`,
            onClick: () => {
              const result = setActiveTicket(state, item.id);
              state = result.state;
              status = '';
              render();
            }
          },
          h('span', { class: 'ticket-card-top' }, h('strong', { text: item.id }), h('span', { class: `status-badge status-${item.status}`, text: statusLabel(item.status) })),
          h('span', { class: 'ticket-card-title', text: item.title }),
          h('small', { text: `${item.equipment} · ${item.location}` })
        )
      )
    );

    const sidebar = h(
      'aside',
      { class: 'desk-sidebar panel', 'aria-label': '角色与工单' },
      h('div', { class: 'section-head' }, h('h2', { text: '角色与工单' }), h('span', { class: 'badge badge-soft', text: `共 ${state.tickets.length} 单` })),
      roleSwitch,
      h('div', { class: 'side-divider' }),
      ticketList,
      newForm
    );

    let operationBody;
    if (!ticket) {
      operationBody = h('p', { class: 'empty-note', text: '请选择左侧工单查看详情。' });
    } else {
      const actionButtons = [];
      for (const action of ACTION_ORDER) {
        if (!actions.includes(action)) continue;
        const rule = TRANSITIONS[action];
        if (action === 'return') {
          const draftKey = ticket.id;
          actionButtons.push(
            h(
              'div',
              { class: 'return-box' },
              h('label', { class: 'field-label', for: 'return-reason' }, '退回原因'),
              h('input', {
                id: 'return-reason',
                class: 'text-input',
                type: 'text',
                maxlength: '160',
                placeholder: '说明需要重新处理的具体问题',
                value: returnDrafts[draftKey] || '',
                'data-fk': 'return-reason',
                onInput: (event) => {
                  returnDrafts[draftKey] = event.target.value;
                }
              }),
              h('button', {
                type: 'button',
                class: 'btn danger',
                'data-fk': `action-${action}`,
                text: '退回报修',
                onClick: () => {
                  const result = applyAction(state, 'return', { reason: returnDrafts[draftKey] || '' });
                  if (!result.ok) {
                    status = errorText(result.reason);
                    render();
                    return;
                  }
                  state = result.state;
                  returnDrafts[draftKey] = '';
                  status = '工单已退回，等待 IT 运维再次处理';
                  render();
                }
              })
            )
          );
          continue;
        }
        actionButtons.push(
          h('button', {
            type: 'button',
            class: `btn ${action === 'confirm' ? 'primary' : action === 'request_acceptance' ? 'primary' : 'ghost'}`,
            'data-fk': `action-${action}`,
            text: rule.label,
            onClick: () => {
              const result = applyAction(state, action);
              if (!result.ok) {
                status = errorText(result.reason);
                render();
                return;
              }
              state = result.state;
              const messages = {
                accept: '已接单，工单进入处理中',
                reprocess: '已重新进入处理，可修改处理结果后再次提交验收',
                request_acceptance: '已提交验收，等待员工确认或退回',
                confirm: '员工已确认解决，工单流程完成'
              };
              status = messages[action] || '工单状态已更新';
              render();
            }
          })
        );
      }

      const itEditing = role === 'it' && ticket.status === 'in_progress';
      let hintText = '当前角色在此状态下没有可用操作';
      if (ticket.status === 'resolved') {
        hintText = '工单已解决，流程结束，可在左侧查看其他工单或新建报修';
      } else if (role === 'it' && ticket.status === 'pending_acceptance') {
        hintText = '等待员工验收，可切换为员工确认或退回';
      } else if (role === 'employee' && ticket.status === 'submitted') {
        hintText = '工单等待 IT 运维接单，可切换为 IT 运维操作';
      } else if (role === 'employee' && ticket.status === 'in_progress') {
        hintText = '当前由 IT 运维处理中，可切换角色查看对应操作';
      } else if (role === 'employee' && ticket.status === 'returned') {
        hintText = '工单已退回，可切换为 IT 运维再次处理';
      }

      operationBody = h(
        'div',
        { class: 'operation-body' },
        h(
          'div',
          { class: 'ticket-head' },
          h(
            'div',
            {},
            h('p', { class: 'eyebrow', text: `工单 ${ticket.id}` }),
            h('h2', { text: ticket.title }),
            h('p', { class: 'ticket-meta', text: `${ticket.equipment} · ${ticket.location} · 提交人 员工` })
          ),
          h('span', { class: `status-badge large status-${ticket.status}`, text: statusLabel(ticket.status) })
        ),
        h('p', { class: 'ticket-desc', text: ticket.description }),
        ticket.returnReason
          ? h('div', { class: 'callout warn' }, h('strong', { text: '最近一次退回原因' }), h('p', { text: ticket.returnReason }))
          : null,
        h(
          'div',
          { class: 'ticket-resolution' },
          h('span', { class: 'field-label', text: '处理结果' }),
          itEditing
            ? h('textarea', {
                id: 'resolution-input',
                class: 'text-input resolution-input',
                rows: '3',
                maxlength: '300',
                'aria-label': '处理结果',
                placeholder: '填写实际处理过程与结果，至少一句具体说明',
                value: ticket.resolution,
                'data-fk': 'resolution-input',
                onInput: (event) => {
                  const result = draftResolution(state, ticket.id, event.target.value);
                  if (result.ok) state = result.state;
                }
              })
            : h(
                'p',
                { class: `resolution-read ${ticket.resolution ? '' : 'is-empty'}` },
                ticket.resolution || (ticket.status === 'submitted' || ticket.status === 'returned' ? '尚未填写处理结果' : '暂无处理结果')
              )
        ),
        h(
          'div',
          { class: 'operation-actions' },
          actionButtons.length
            ? actionButtons
            : h('p', { class: 'micro action-hint', text: hintText })
        )
      );
    }

    const operationPanel = h(
      'section',
      { class: 'panel desk-operation', 'aria-label': '工单操作' },
      h(
        'div',
        { class: 'section-head' },
        h('div', {}, h('p', { class: 'eyebrow', text: '当前操作' }), h('h2', { text: `${roleLabel(state.role)}视图` })),
        h('p', { class: 'micro', text: '权限同时校验角色与工单状态' })
      ),
      operationBody
    );

    const auditPanel = h(
      'section',
      { class: 'panel desk-audit', 'aria-label': '审计时间线' },
      h(
        'div',
        { class: 'section-head' },
        h('div', {}, h('p', { class: 'eyebrow', text: '审计时间线' }), h('h2', { text: ticket ? `${ticket.id} 流转记录` : '暂无工单' })),
        h('span', { class: 'badge badge-soft', text: `${ticket ? ticket.audit.length : 0} 条记录` })
      ),
      ticket
        ? h(
            'ol',
            { class: 'audit-list' },
            ticket.audit.map((entry, index) =>
              h(
                'li',
                { class: `audit-item ${index === ticket.audit.length - 1 ? 'is-latest' : ''}` },
                h('span', { class: 'audit-dot', 'aria-hidden': 'true' }),
                h(
                  'div',
                  { class: 'audit-body' },
                  h(
                    'div',
                    { class: 'audit-top' },
                    h('strong', { text: `步骤 ${entry.seq} · ${entry.note}` }),
                    h('span', { class: 'audit-role', text: roleLabel(entry.actorRole) })
                  ),
                  h('p', { class: 'audit-transition', text: `${entry.from ? statusLabel(entry.from) : '新建'} → ${statusLabel(entry.to)}` }),
                  entry.detail ? h('p', { class: 'audit-detail', text: entry.detail }) : null
                )
              )
            )
          )
        : h('p', { class: 'empty-note', text: '暂无审计记录。' })
    );

    setChildren(
      root,
      h(
        'div',
        { class: 'app-shell desk-app' },
        h(
          'header',
          { class: 'app-hero' },
          h(
            'div',
            { class: 'hero-copy' },
            h('p', { class: 'eyebrow', text: '云帆 Work · 报修协作' }),
            h('h1', { text: '从报修到验收' }),
            h('p', { class: 'lede', text: '先接手投影仪报修单。提交处理结果后，切换到员工身份，决定退回还是验收。' })
          ),
          h('div', { class: 'hero-note' }, h('span', { class: 'dot' }), h('span', { text: '角色模拟 · 不接入真实系统' }))
        ),
        h('div', { class: 'desk-layout' }, sidebar, h('div', { class: 'desk-main' }, operationPanel, auditPanel)),
        h('p', { class: 'status-line wide', role: 'status', text: status || '样例工单为待接单状态，默认以 IT 运维查看，可直接点击接单。' })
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
      state = resetDesk();
      status = '已恢复云帆 Work 的样例工单初始状态';
      showNewForm = false;
      for (const key of Object.keys(newDraft)) newDraft[key] = '';
      for (const key of Object.keys(returnDrafts)) delete returnDrafts[key];
      render();
    },
    destroy() {}
  };
}
