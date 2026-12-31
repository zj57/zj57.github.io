// 云帆 Work · 报修协作纯逻辑。权限同时校验角色与工单状态，仅用于前端流程演示。
export const ROLES = [
  { id: 'employee', label: '员工', desc: '提交报修、退回不通过的处理、确认解决' },
  { id: 'it', label: 'IT 运维', desc: '接单、填写处理结果、提交验收' }
];

export const STATUSES = [
  { id: 'submitted', label: '待接单' },
  { id: 'in_progress', label: '处理中' },
  { id: 'pending_acceptance', label: '待验收' },
  { id: 'returned', label: '已退回' },
  { id: 'resolved', label: '已解决' }
];

export const OPEN_STATUSES = ['submitted', 'in_progress', 'pending_acceptance', 'returned'];

// 每个动作同时声明允许的角色与前置状态。
export const TRANSITIONS = {
  accept: {
    label: '接单',
    roles: ['it'],
    from: ['submitted'],
    to: 'in_progress',
    audit: 'IT 接单，开始处理'
  },
  reprocess: {
    label: '再次处理',
    roles: ['it'],
    from: ['returned'],
    to: 'in_progress',
    audit: 'IT 重新处理退回工单'
  },
  request_acceptance: {
    label: '提交验收',
    roles: ['it'],
    from: ['in_progress'],
    to: 'pending_acceptance',
    audit: 'IT 提交处理结果等待验收'
  },
  return: {
    label: '退回',
    roles: ['employee'],
    from: ['pending_acceptance'],
    to: 'returned',
    audit: '员工退回并说明原因'
  },
  confirm: {
    label: '确认解决',
    roles: ['employee'],
    from: ['pending_acceptance'],
    to: 'resolved',
    audit: '员工确认问题已解决'
  }
};

export const ACTION_ORDER = ['accept', 'reprocess', 'request_acceptance', 'return', 'confirm'];

const roleMap = new Map(ROLES.map((role) => [role.id, role]));
const statusMap = new Map(STATUSES.map((status) => [status.id, status]));

export function getRole(id) {
  return roleMap.get(id) || null;
}

export function getStatus(id) {
  return statusMap.get(id) || null;
}

export function statusLabel(id) {
  const found = statusMap.get(id);
  return found ? found.label : id;
}

export function roleLabel(id) {
  const found = roleMap.get(id);
  return found ? found.label : id;
}

const SAMPLE_TICKET = {
  id: 'T-1001',
  title: '三层会议室投影仪无信号',
  equipment: '投影仪',
  location: '三层会议室',
  description: '会议开始前画面间歇黑屏，重新插拔线缆后仍无信号。',
  status: 'submitted',
  createdBy: 'employee',
  resolution: '',
  returnReason: '',
  audit: [
    {
      seq: 1,
      action: 'submit',
      actorRole: 'employee',
      from: null,
      to: 'submitted',
      note: '员工提交报修',
      detail: '设备 投影仪 · 位置 三层会议室'
    }
  ]
};

function cloneTicket(ticket) {
  return {
    ...ticket,
    audit: ticket.audit.map((entry) => ({ ...entry }))
  };
}

function cloneState(state) {
  return {
    role: state.role,
    activeTicketId: state.activeTicketId,
    nextId: state.nextId,
    tickets: state.tickets.map(cloneTicket)
  };
}

export function createInitialState() {
  return {
    role: 'it',
    activeTicketId: SAMPLE_TICKET.id,
    nextId: 1002,
    tickets: [cloneTicket(SAMPLE_TICKET)]
  };
}

export function resetDesk() {
  return createInitialState();
}

export function setRole(state, role) {
  if (!roleMap.has(role)) return { ok: false, reason: 'unknown-role', state: cloneState(state) };
  const next = cloneState(state);
  next.role = role;
  return { ok: true, state: next };
}

export function setActiveTicket(state, ticketId) {
  if (!state.tickets.some((ticket) => ticket.id === ticketId)) {
    return { ok: false, reason: 'missing-ticket', state: cloneState(state) };
  }
  const next = cloneState(state);
  next.activeTicketId = ticketId;
  return { ok: true, state: next };
}

export function getTicket(state, ticketId = state.activeTicketId) {
  const found = state.tickets.find((ticket) => ticket.id === ticketId);
  return found ? cloneTicket(found) : null;
}

export function isOpenStatus(status) {
  return OPEN_STATUSES.includes(status);
}

function normalizeKey(text) {
  return String(text || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function cleanText(value, max) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

// 角色与状态双重校验，返回具体失败原因。
export function canTransition(role, status, action) {
  const rule = TRANSITIONS[action];
  if (!rule) return { ok: false, reason: 'unknown-action' };
  if (!roleMap.has(role)) return { ok: false, reason: 'unknown-role' };
  if (!statusMap.has(status)) return { ok: false, reason: 'unknown-status' };
  if (!rule.roles.includes(role)) return { ok: false, reason: 'role' };
  if (!rule.from.includes(status)) return { ok: false, reason: 'status' };
  return { ok: true, reason: null };
}

export function allowedActions(role, status) {
  return ACTION_ORDER.filter((action) => canTransition(role, status, action).ok);
}

export function submitTicket(state, input = {}) {
  if (state.role !== 'employee') {
    return { ok: false, reason: 'role', state: cloneState(state) };
  }
  const title = cleanText(input.title, 40);
  const equipment = cleanText(input.equipment, 30);
  const location = cleanText(input.location, 30);
  const description = cleanText(input.description, 160);
  if (!title || !equipment || !location || !description) {
    return { ok: false, reason: 'blank', field: !title ? 'title' : !equipment ? 'equipment' : !location ? 'location' : 'description', state: cloneState(state) };
  }
  const key = `${normalizeKey(equipment)}|${normalizeKey(title)}`;
  const duplicate = state.tickets.some((ticket) => {
    if (!isOpenStatus(ticket.status)) return false;
    return `${normalizeKey(ticket.equipment)}|${normalizeKey(ticket.title)}` === key;
  });
  if (duplicate) {
    return { ok: false, reason: 'duplicate', state: cloneState(state) };
  }

  const next = cloneState(state);
  const id = `T-${next.nextId}`;
  next.nextId += 1;
  const ticket = {
    id,
    title,
    equipment,
    location,
    description,
    status: 'submitted',
    createdBy: 'employee',
    resolution: '',
    returnReason: '',
    audit: [
      {
        seq: 1,
        action: 'submit',
        actorRole: 'employee',
        from: null,
        to: 'submitted',
        note: '员工提交报修',
        detail: `设备 ${equipment} · 位置 ${location}`
      }
    ]
  };
  next.tickets.push(ticket);
  next.activeTicketId = id;
  return { ok: true, ticket: cloneTicket(ticket), state: next };
}

export function draftResolution(state, ticketId, text) {
  const ticket = state.tickets.find((item) => item.id === ticketId);
  if (!ticket) return { ok: false, reason: 'missing-ticket', state: cloneState(state) };
  if (state.role !== 'it') return { ok: false, reason: 'role', state: cloneState(state) };
  if (ticket.status !== 'in_progress') return { ok: false, reason: 'status', state: cloneState(state) };
  const next = cloneState(state);
  const target = next.tickets.find((item) => item.id === ticketId);
  target.resolution = cleanText(text, 300);
  return { ok: true, state: next };
}

export function applyAction(state, action, options = {}) {
  const ticketId = options.ticketId || state.activeTicketId;
  const role = options.role || state.role;
  const ticket = state.tickets.find((item) => item.id === ticketId);
  if (!ticket) return { ok: false, reason: 'missing-ticket', state: cloneState(state) };

  const check = canTransition(role, ticket.status, action);
  if (!check.ok) return { ok: false, reason: check.reason, state: cloneState(state) };

  const rule = TRANSITIONS[action];
  const next = cloneState(state);
  const target = next.tickets.find((item) => item.id === ticketId);

  let detail = '';
  if (action === 'request_acceptance') {
    const resolution = cleanText(
      options.resolution !== undefined ? options.resolution : target.resolution,
      300
    );
    if (!resolution) {
      return { ok: false, reason: 'resolution-blank', state: cloneState(state) };
    }
    target.resolution = resolution;
    detail = `处理结果 ${resolution}`;
  } else if (action === 'return') {
    const reason = cleanText(options.reason, 160);
    if (!reason) {
      return { ok: false, reason: 'reason-blank', state: cloneState(state) };
    }
    target.returnReason = reason;
    detail = `退回原因 ${reason}`;
  } else if (action === 'reprocess') {
    target.returnReason = '';
  }

  const from = target.status;
  target.status = rule.to;
  target.audit.push({
    seq: target.audit.length + 1,
    action,
    actorRole: role,
    from,
    to: rule.to,
    note: rule.audit,
    detail
  });

  return { ok: true, ticket: cloneTicket(target), state: next };
}

export function ticketSummary(state) {
  const ticket = getTicket(state);
  if (!ticket) return null;
  const actions = allowedActions(state.role, ticket.status);
  return {
    ticket,
    actions,
    roleLabel: roleLabel(state.role),
    statusLabel: statusLabel(ticket.status)
  };
}

export function resetDeskTicketId() {
  return SAMPLE_TICKET.id;
}
