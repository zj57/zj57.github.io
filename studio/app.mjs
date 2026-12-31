import { APPS, getApp, normalizeApp, parseRoute, routeUrl } from './logic/registry.mjs';
import { mount as mountBud } from './apps/bud.mjs';
import { mount as mountCare } from './apps/care.mjs';
import { mount as mountLens } from './apps/lens.mjs';
import { mount as mountDesk } from './apps/desk.mjs';
import { mount as mountStory } from './apps/story.mjs';
import { mount as mountMap } from './apps/map.mjs';

const VIEWS = {
  bud: mountBud,
  care: mountCare,
  lens: mountLens,
  desk: mountDesk,
  story: mountStory,
  map: mountMap
};

const appRoot = document.getElementById('app');
const navLinks = Array.from(document.querySelectorAll('[data-app]'));
const resetButton = document.getElementById('reset-app');
let currentId = null;
let instance = null;
// Keep edits in memory across tabs. The graph owns a canvas and resize listener.
const views = new Map();

function syncChrome(app) {
  document.body.dataset.app = app.id;
  document.title = `${app.name} · ZJ57 交互作品`;
  for (const link of navLinks) {
    const active = link.dataset.app === app.id;
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

function renderRoute(id, historyMode = 'none') {
  const route = parseRoute(location.search);
  const appId = normalizeApp(id);
  if (route.fallback || route.app !== appId) {
    if (historyMode !== 'none') {
      history.replaceState({ app: appId }, '', routeUrl(appId));
    } else if (location.search && route.fallback) {
      history.replaceState({ app: appId }, '', routeUrl(appId));
    }
  }
  if (currentId === appId && instance) {
    syncChrome(getApp(appId));
    return;
  }
  if (currentId === 'map' && instance) instance.destroy();
  appRoot.replaceChildren();
  const app = getApp(appId);
  syncChrome(app);
  let view = views.get(appId);
  if (view) {
    appRoot.appendChild(view.container);
  } else {
    const container = document.createElement('div');
    appRoot.appendChild(container);
    view = { container, instance: VIEWS[appId](container) };
    if (appId !== 'map') views.set(appId, view);
  }
  instance = view.instance;
  if (currentId !== null) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    appRoot.focus({ preventScroll: true });
  }
  currentId = appId;
}

function navigate(appId, push = true) {
  const target = normalizeApp(appId);
  if (push && target !== currentId) {
    try {
      history.pushState({ app: target }, '', routeUrl(target));
    } catch (error) {
      location.search = routeUrl(target);
      return;
    }
  }
  renderRoute(target, push ? 'push' : 'none');
}

for (const link of navLinks) {
  link.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const id = link.dataset.app;
    if (!id) return;
    event.preventDefault();
    navigate(id, true);
  });
}

if (resetButton) {
  resetButton.addEventListener('click', () => {
    if (instance && typeof instance.reset === 'function') {
      instance.reset();
      resetButton.focus({ preventScroll: true });
    }
  });
}

window.addEventListener('popstate', () => {
  const route = parseRoute(location.search);
  const id = route.app;
  if (currentId !== id || !instance) {
    renderRoute(id, 'pop');
  } else {
    syncChrome(getApp(id));
  }
});

if (APPS.length) {
  renderRoute(parseRoute(location.search).app, 'boot');
}
