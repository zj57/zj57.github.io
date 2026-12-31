import {
  NODES,
  EDGES,
  VIEW_DEFAULTS,
  createInitialState,
  resetMap,
  setQuery,
  filteredNodes,
  selectNode,
  neighborsOf,
  adjacentIdSet,
  isEdgeActive,
  rotateView,
  zoomView,
  resetView,
  projectAll,
  placeLabels,
  getNode
} from '../logic/map.mjs?v=2';
import { h, setChildren } from '../ui.mjs';

const KIND_LABEL = { interactive: '交互作品', site: '公开站' };

function roundedRect(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function mount(root) {
  let state = createInitialState();
  let status = '用方向键旋转星图，用加减键缩放，按 0 复位。';
  let cssW = 0;
  let cssH = 0;
  let lastProjection = [];
  let destroyed = false;
  let resizeObserver = null;

  const searchInput = h('input', {
    id: 'map-search',
    class: 'text-input map-search',
    type: 'search',
    maxlength: '30',
    placeholder: '搜索作品名、主题或类型',
    'aria-label': '搜索作品节点',
    onInput: (event) => {
      state = setQuery(state, event.target.value);
      renderList();
      renderCanvas();
      updateCount();
    }
  });

  const canvas = h('canvas', {
    id: 'map-canvas',
    class: 'map-canvas',
    tabindex: '0',
    role: 'img',
    'aria-label': '作品三维关系图，可拖动旋转，方向键旋转，加减键缩放',
    onKeydown: (event) => {
      if (event.key === 'ArrowLeft') {
        state = rotateView(state, -0.14, 0);
        renderCanvas();
        event.preventDefault();
      } else if (event.key === 'ArrowRight') {
        state = rotateView(state, 0.14, 0);
        renderCanvas();
        event.preventDefault();
      } else if (event.key === 'ArrowUp') {
        state = rotateView(state, 0, -0.12);
        renderCanvas();
        event.preventDefault();
      } else if (event.key === 'ArrowDown') {
        state = rotateView(state, 0, 0.12);
        renderCanvas();
        event.preventDefault();
      } else if (event.key === '+' || event.key === '=') {
        state = zoomView(state, 1.15);
        renderCanvas();
        updateReadout();
        event.preventDefault();
      } else if (event.key === '-' || event.key === '_') {
        state = zoomView(state, 0.87);
        renderCanvas();
        updateReadout();
        event.preventDefault();
      } else if (event.key === '0') {
        state = resetView(state);
        renderCanvas();
        updateReadout();
        event.preventDefault();
      }
    }
  });

  const zoomReadout = h('span', { class: 'zoom-readout', text: '100%' });
  const listCount = h('p', { class: 'micro' });
  const listContainer = h('div', { class: 'map-list' });
  const detailContainer = h('section', { class: 'panel map-detail', 'aria-label': '节点详情与关联原因' });
  const statusLine = h('p', { class: 'status-line wide', role: 'status' });

  function updateStatus() {
    statusLine.textContent = status;
  }

  function updateReadout() {
    zoomReadout.textContent = `${Math.round(state.zoom * 100)}%`;
  }

  function updateCount() {
    const matches = filteredNodes(state);
    listCount.textContent = state.query.trim()
      ? `匹配 ${matches.length} / ${NODES.length} 个节点`
      : `共 ${NODES.length} 个作品节点，选中后可查看关联原因`;
  }

  function renderList() {
    const nodes = filteredNodes(state);
    if (!nodes.length) {
      setChildren(listContainer, h('p', { class: 'empty-note', text: '没有匹配的作品，试试搜索 报修、工单、配色 或 故事' }));
      return;
    }
    setChildren(
      listContainer,
      nodes.map((node) =>
        h(
          'div',
          { class: `map-row ${node.kind} ${node.id === state.selectedId ? 'is-active' : ''}` },
          h(
            'button',
            {
              type: 'button',
              class: 'map-row-select',
              'aria-pressed': node.id === state.selectedId ? 'true' : 'false',
              'data-node': node.id,
              'data-fk': `map-row-${node.id}`,
              onClick: () => {
                state = selectNode(state, node.id);
                updateDetail();
                updateRowSelection();
                renderCanvas();
                status = `已选中 ${node.name}，共有 ${neighborsOf(node.id).length} 条关联原因`;
                updateStatus();
              }
            },
            h('span', { class: `kind-dot ${node.kind}`, 'aria-hidden': 'true' }),
            h(
              'span',
              { class: 'map-row-text' },
              h('strong', { text: node.name }),
              h('small', { text: `${node.subtitle} · ${KIND_LABEL[node.kind]}` })
            )
          ),
          h(
            'a',
            {
              class: 'map-row-open',
              href: node.href,
              'aria-label': `打开 ${node.name}`,
              ...(node.kind === 'site' ? { target: '_blank', rel: 'noopener noreferrer' } : {})
            },
            '打开'
          )
        )
      )
    );
  }

  function updateRowSelection() {
    for (const row of listContainer.querySelectorAll('.map-row')) {
      const button = row.querySelector('.map-row-select');
      if (!button) continue;
      const active = button.dataset.node === state.selectedId;
      row.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function updateDetail(focusKey = null) {
    const node = state.selectedId ? getNode(state.selectedId) : null;
    if (!node) {
      setChildren(
        detailContainer,
        h('div', { class: 'section-head' }, h('h2', { text: '节点详情' })),
        h('p', { class: 'empty-note', text: '在画布或列表中选择一个节点，查看它的关联原因与打开入口。' })
      );
      return;
    }
    const reasons = neighborsOf(node.id);
    setChildren(
      detailContainer,
      h(
        'div',
        { class: 'section-head' },
        h('div', {}, h('p', { class: 'eyebrow', text: KIND_LABEL[node.kind] }), h('h2', { text: node.name })),
        h('span', { class: 'badge badge-soft', text: node.subtitle })
      ),
      h('p', { class: 'detail-desc', text: node.summary }),
      h(
        'div',
        { class: 'detail-open-row' },
        h(
          'a',
          {
            class: 'btn primary small',
            href: node.href,
            'data-fk': 'map-open-project',
            ...(node.kind === 'site' ? { target: '_blank', rel: 'noopener noreferrer' } : {})
          },
          '打开项目'
        ),
        h('span', { class: 'micro', text: `${node.href} · ${reasons.length} 条关联` })
      ),
      h('h3', { class: 'reasons-title', text: '关联原因' }),
      h(
        'ul',
        { class: 'reason-list' },
        reasons.map((item) => {
          const key = `map-neighbor-${item.node.id}`;
          return h(
            'li',
            {},
            h(
              'button',
              {
                type: 'button',
                class: 'reason-btn',
                'data-fk': key,
                onClick: () => {
                  state = selectNode(state, item.node.id);
                  updateDetail(key);
                  updateRowSelection();
                  renderCanvas();
                  status = `已切换到 ${item.node.name}，查看新的关联原因`;
                  updateStatus();
                }
              },
              h('span', { class: 'reason-node', text: item.node.name }),
              h('span', { class: 'reason-text', text: item.reason })
            )
          );
        })
      )
    );
    if (focusKey) {
      const target = detailContainer.querySelector(`[data-fk="${focusKey}"]`);
      if (target) target.focus({ preventScroll: true });
    }
  }

  function resizeCanvas() {
    if (!canvas.isConnected) return;
    const rect = canvas.getBoundingClientRect();
    cssW = Math.max(0, Math.round(rect.width));
    cssH = Math.max(0, Math.round(rect.height));
    if (cssW === 0 || cssH === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawScene(ctx);
  }

  function drawScene(ctx) {
    ctx.clearRect(0, 0, cssW, cssH);
    const minDim = Math.min(cssW, cssH);
    const projection = projectAll(state, cssW, cssH);
    lastProjection = projection;
    const byId = new Map(projection.map((item) => [item.node.id, item]));
    const matches = new Set(filteredNodes(state).map((node) => node.id));
    const hasQuery = state.query.trim().length > 0;
    const adjacent = adjacentIdSet(state);
    const selectedId = state.selectedId;
    const baseFocal = (minDim * 0.95) / 5.4;

    ctx.lineCap = 'round';
    for (const edge of EDGES) {
      const a = byId.get(edge.from);
      const b = byId.get(edge.to);
      if (!a || !b || !a.visible || !b.visible) continue;
      const active = isEdgeActive(edge, selectedId);
      const searchDim = hasQuery && !(matches.has(edge.from) && matches.has(edge.to));
      let alpha = 0.22;
      if (selectedId) alpha = active ? 0.88 : 0.1;
      if (searchDim) alpha *= 0.35;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = active ? `rgba(183,156,255,${alpha})` : `rgba(125,150,210,${alpha})`;
      ctx.lineWidth = active ? 1.8 : 1;
      ctx.stroke();
    }

    const sorted = projection.slice().sort((a, b) => b.depth - a.depth);
    for (const item of sorted) {
      if (!item.visible) continue;
      const node = item.node;
      const isSelected = node.id === selectedId;
      const isNeighbor = adjacent.has(node.id) && !isSelected;
      const isMatch = matches.has(node.id);
      const dimmed = (hasQuery && !isMatch) || (selectedId && !adjacent.has(node.id));
      const depthScale = Math.max(0.72, Math.min(1.45, item.scale / baseFocal));
      const radius = (node.kind === 'interactive' ? 8 : 5.6) * depthScale;
      const fill = node.kind === 'interactive' ? '#9c8cff' : '#62cfe3';
      const stroke = node.kind === 'interactive' ? '#ebe6ff' : '#d7f7ff';

      ctx.globalAlpha = dimmed ? 0.26 : 1;
      if (isSelected) {
        ctx.beginPath();
        ctx.arc(item.x, item.y, radius + 7, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(183,156,255,.55)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(item.x, item.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = isSelected ? 2.4 : isNeighbor ? 1.8 : 1;
      ctx.strokeStyle = stroke;
      ctx.stroke();
      if (hasQuery && isMatch && !dimmed) {
        ctx.beginPath();
        ctx.arc(item.x, item.y, radius + 4, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(127,224,168,.75)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    const labelItems = projection
      .filter((item) => item.visible)
      .map((item) => {
        const node = item.node;
        let priority = node.kind === 'interactive' ? 40 : 20;
        if (hasQuery && matches.has(node.id)) priority += 50;
        if (adjacent.has(node.id)) priority += 30;
        if (node.id === selectedId) priority += 60;
        return { id: node.id, x: item.x, y: item.y, text: node.name, priority };
      });
    const placements = placeLabels(labelItems, cssW, cssH, { fontSize: 12, pad: 5, gap: 10 });
    for (let i = 0; i < placements.length; i += 1) {
      const placement = placements[i];
      if (!placement.visible || !placement.box) continue;
      const nodeId = placement.id;
      const node = getNode(nodeId);
      const isSelected = nodeId === selectedId;
      const isNeighbor = adjacent.has(nodeId) && !isSelected;
      const dimmed = (hasQuery && !matches.has(nodeId) && !adjacent.has(nodeId)) || (selectedId && !adjacent.has(nodeId));
      const box = placement.box;
      ctx.globalAlpha = dimmed ? 0.45 : 1;
      roundedRect(ctx, box.x, box.y, box.w, box.h, 6);
      ctx.fillStyle = isSelected ? 'rgba(76,58,132,.92)' : 'rgba(8,13,25,.84)';
      ctx.fill();
      ctx.strokeStyle = isSelected ? 'rgba(196,178,255,.9)' : isNeighbor ? 'rgba(126,158,235,.55)' : 'rgba(74,90,130,.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = isSelected ? '#ffffff' : isNeighbor ? '#e3e9ff' : '#b9c6de';
      ctx.font = '600 12px "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(node ? node.name : '', box.x + 6, box.y + box.h / 2 + 0.5);
      ctx.globalAlpha = 1;
    }
  }

  function renderCanvas() {
    if (destroyed) return;
    if (cssW === 0 || cssH === 0) resizeCanvas();
    else {
      const rect = canvas.getBoundingClientRect();
      if (Math.round(rect.width) !== cssW || Math.round(rect.height) !== cssH) {
        resizeCanvas();
        return;
      }
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawScene(ctx);
      }
    }
    updateReadout();
  }

  // 指针交互，支持鼠标与触摸拖动、双指缩放以及轻点选中。
  const pointers = new Map();
  let dragState = null;
  let pinchState = null;

  function pointerPos(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture?.(event.pointerId);
    const pos = pointerPos(event);
    pointers.set(event.pointerId, pos);
    if (pointers.size === 1) {
      dragState = { id: event.pointerId, lastX: pos.x, lastY: pos.y, startX: pos.x, startY: pos.y, moved: false };
      pinchState = null;
    } else if (pointers.size === 2) {
      const list = Array.from(pointers.values());
      pinchState = { distance: Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y) };
      dragState = null;
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!pointers.has(event.pointerId)) return;
    const pos = pointerPos(event);
    pointers.set(event.pointerId, pos);
    if (pointers.size === 2 && pinchState) {
      const list = Array.from(pointers.values());
      const distance = Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
      if (pinchState.distance > 0 && distance > 0) {
        const factor = distance / pinchState.distance;
        state = zoomView(state, factor);
        pinchState.distance = distance;
        renderCanvas();
      }
      return;
    }
    if (!dragState || dragState.id !== event.pointerId) return;
    const dx = pos.x - dragState.lastX;
    const dy = pos.y - dragState.lastY;
    dragState.lastX = pos.x;
    dragState.lastY = pos.y;
    if (Math.hypot(pos.x - dragState.startX, pos.y - dragState.startY) > 4) dragState.moved = true;
    if (dragState.moved) {
      state = rotateView(state, dx * 0.008, dy * 0.006);
      renderCanvas();
    }
  });

  function endPointer(event) {
    const pos = pointerPos(event);
    const wasSingle = pointers.size === 1;
    pointers.delete(event.pointerId);
    if (wasSingle && dragState && dragState.id === event.pointerId) {
      const isClick = !dragState.moved;
      dragState = null;
      pinchState = null;
      if (isClick) {
        let best = null;
        let bestDist = 20;
        for (const item of lastProjection) {
          if (!item.visible) continue;
          const dist = Math.hypot(item.x - pos.x, item.y - pos.y);
          if (dist < bestDist) {
            bestDist = dist;
            best = item.node.id;
          }
        }
        if (best) {
          state = selectNode(state, best);
          updateDetail();
          updateRowSelection();
          renderCanvas();
          status = `已选中 ${getNode(best).name}，关联节点已高亮`;
          updateStatus();
        }
      }
    } else if (pointers.size < 2) {
      pinchState = null;
      if (pointers.size === 0) dragState = null;
    }
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  const onWheel = (event) => {
    event.preventDefault();
    const factor = event.deltaY < 0 ? 1.1 : 0.9;
    state = zoomView(state, factor);
    renderCanvas();
  };
  canvas.addEventListener('wheel', onWheel, { passive: false });

  const toolbar = h(
    'div',
    { class: 'map-toolbar' },
    h(
      'div',
      { class: 'map-search-wrap' },
      h('label', { class: 'field-label', for: 'map-search' }, '搜索节点'),
      searchInput
    ),
    h(
      'div',
      { class: 'map-view-actions', role: 'group', 'aria-label': '视角控制' },
      h('button', {
        type: 'button',
        class: 'btn small subtle',
        'data-fk': 'map-zoom-in',
        text: '放大',
        onClick: () => {
          state = zoomView(state, 1.18);
          renderCanvas();
        }
      }),
      h('button', {
        type: 'button',
        class: 'btn small subtle',
        'data-fk': 'map-zoom-out',
        text: '缩小',
        onClick: () => {
          state = zoomView(state, 0.85);
          renderCanvas();
        }
      }),
      h('button', {
        type: 'button',
        class: 'btn small ghost',
        'data-fk': 'map-reset-view',
        text: '视角复位',
        onClick: () => {
          state = resetView(state);
          renderCanvas();
          status = '视角已复位到默认角度与缩放';
          updateStatus();
        }
      }),
      zoomReadout
    )
  );

  const stage = h(
    'section',
    { class: 'panel map-stage', 'aria-label': '三维关系图画布' },
    toolbar,
    h(
      'div',
      { class: 'map-canvas-wrap' },
      canvas,
      h('p', { class: 'map-hint', text: '拖动旋转 · 滚轮或双指缩放 · 轻点节点查看关联' })
    ),
    h(
      'div',
      { class: 'map-legend' },
      h('span', {}, h('i', { class: 'kind-dot interactive', 'aria-hidden': 'true' }), '交互作品'),
      h('span', {}, h('i', { class: 'kind-dot site', 'aria-hidden': 'true' }), '公开站')
    )
  );

  const side = h(
    'aside',
    { class: 'map-side' },
    detailContainer,
    h(
      'section',
      { class: 'panel map-list-panel', 'aria-label': '作品文字列表' },
      h(
        'div',
        { class: 'section-head' },
        h('div', {}, h('p', { class: 'eyebrow', text: '文字列表' }), h('h2', { text: '全部作品' })),
        listCount
      ),
      listContainer
    )
  );

  setChildren(
    root,
    h(
      'div',
      { class: 'app-shell map-app' },
      h(
        'header',
        { class: 'app-hero' },
        h(
          'div',
          { class: 'hero-copy' },
          h('p', { class: 'eyebrow', text: '作品星图 · 3D 项目关系图' }),
          h('h1', { text: '顺着连线找作品' }),
          h('p', { class: 'lede', text: '拖动星图，选一个项目。亮起的连线会告诉你，它和其他作品有什么共同点。' })
        ),
        h('div', { class: 'hero-note' }, h('span', { class: 'dot' }), h('span', { text: `${NODES.length} 个项目 · 3D 视图` }))
      ),
      h('div', { class: 'map-layout' }, stage, side),
      statusLine
    )
  );

  updateCount();
  renderList();
  updateDetail();
  statusLine.textContent = status;

  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(() => renderCanvas());
    observer.observe(canvas.parentElement);
    resizeObserver = observer;
  }
  const onWindowResize = () => renderCanvas();
  window.addEventListener('resize', onWindowResize);
  requestAnimationFrame(() => renderCanvas());

  return {
    reset() {
      state = resetMap();
      searchInput.value = '';
      renderList();
      updateDetail();
      updateCount();
      renderCanvas();
      status = '已恢复作品星图的默认视角与选中节点';
      updateStatus();
    },
    destroy() {
      destroyed = true;
      window.removeEventListener('resize', onWindowResize);
      if (resizeObserver) resizeObserver.disconnect();
      canvas.removeEventListener('wheel', onWheel);
    }
  };
}
