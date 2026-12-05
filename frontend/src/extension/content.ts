import { extractThreadText, fillCompose } from './domAdapters';

const EXTENSION_ORIGIN = new URL(chrome.runtime.getURL('/')).origin;
const TRIGGER_ATTR = 'data-mailcraft-trigger';

let drawerHost: HTMLElement | null = null;
let drawerFrame: HTMLIFrameElement | null = null;
let activeScope: HTMLElement | null = null;

const SPARK = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c.7 4.4 2.1 5.8 6.5 6.5-4.4.7-5.8 2.1-6.5 6.5-.7-4.4-2.1-5.8-6.5-6.5C9.9 7.8 11.3 6.4 12 2zM19 14c.4 2.4 1.1 3.1 3.5 3.5-2.4.4-3.1 1.1-3.5 3.5-.4-2.4-1.1-3.1-3.5-3.5 2.4-.4 3.1-1.1 3.5-3.5z"/></svg>`;

const DRAWER_CSS = `
  :host { all: initial; }
  .drawer { position: fixed; top: 0; right: 0; bottom: 0; width: min(440px, 100vw); z-index: 2147483646;
    transform: translateX(104%); transition: transform .32s cubic-bezier(.22,1,.36,1);
    box-shadow: -24px 0 60px rgba(0,0,0,.45); background: #0B0C0E; border-left: 1px solid rgba(255,255,255,.08); }
  .drawer.open { transform: translateX(0); }
  iframe { width: 100%; height: 100%; border: 0; background: #0B0C0E; color-scheme: dark; }
`;

const TRIGGER_CSS = `
  :host { all: initial; }
  button { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
    padding: 6px 11px 6px 9px; border-radius: 999px; color: #F8FAFC; font: 600 12px/1 Inter, system-ui, sans-serif;
    background: linear-gradient(135deg, #6366F1, #8B5CF6); box-shadow: 0 6px 18px -6px rgba(99,102,241,.7), inset 0 0 0 1px rgba(255,255,255,.18);
    transition: transform .18s ease, box-shadow .18s ease; }
  button:hover { transform: translateY(-1px); box-shadow: 0 10px 24px -6px rgba(99,102,241,.85), inset 0 0 0 1px rgba(255,255,255,.28); }
  button:focus-visible { outline: 2px solid #F8FAFC; outline-offset: 2px; }
`;

function ensureDrawer(): void {
  if (drawerHost) return;
  drawerHost = document.createElement('div');
  drawerHost.id = 'mailcraft-drawer-host';
  const shadow = drawerHost.attachShadow({ mode: 'open' });
  shadow.innerHTML = `<style>${DRAWER_CSS}</style><aside class="drawer" aria-label="Mailcraft"><iframe title="Mailcraft" allow="clipboard-write"></iframe></aside>`;
  drawerFrame = shadow.querySelector('iframe');
  if (drawerFrame) drawerFrame.src = chrome.runtime.getURL('popup.html?drawer=1');
  document.documentElement.appendChild(drawerHost);
}

function setDrawerOpen(open: boolean): void {
  ensureDrawer();
  const drawer = drawerHost?.shadowRoot?.querySelector('.drawer');
  if (!drawer) return;
  if (open) requestAnimationFrame(() => drawer.classList.add('open'));
  else drawer.classList.remove('open');
}

function attachTrigger(root: HTMLElement): void {
  if (root.querySelector(`:scope > [${TRIGGER_ATTR}]`)) return;
  if (getComputedStyle(root).position === 'static') root.style.position = 'relative';

  const host = document.createElement('div');
  host.setAttribute(TRIGGER_ATTR, '');
  host.style.cssText = 'position:absolute;right:16px;bottom:62px;z-index:1000;';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `<style>${TRIGGER_CSS}</style><button type="button" aria-label="Write with Mailcraft">${SPARK}Mailcraft</button>`;
  shadow.querySelector('button')?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    activeScope = root;
    setDrawerOpen(true);
  });
  root.appendChild(host);
}

function findComposeRoots(): HTMLElement[] {
  const roots = new Set<HTMLElement>();

  document.querySelectorAll<HTMLElement>('input[name="subjectbox"]').forEach((el) => {
    const root = el.closest<HTMLElement>('div[role="dialog"]') ?? el.closest<HTMLElement>('form')?.parentElement ?? null;
    if (root) roots.add(root);
  });

  document
    .querySelectorAll<HTMLElement>('div[role="textbox"][aria-label^="Message body"], div[aria-label^="Message body"][contenteditable="true"]')
    .forEach((el) => {
      const root = el.closest<HTMLElement>('[role="main"]') ?? el.parentElement?.parentElement ?? null;
      if (root) roots.add(root);
    });

  return Array.from(roots);
}

function scan(): void {
  findComposeRoots().forEach(attachTrigger);
}

window.addEventListener('message', (event: MessageEvent) => {
  if (event.origin !== EXTENSION_ORIGIN || event.source !== drawerFrame?.contentWindow) return;
  const data = event.data as { type?: string; id?: string; subject?: string; body?: string } | undefined;
  if (!data?.type) return;

  const reply = (payload: Record<string, unknown>) =>
    drawerFrame?.contentWindow?.postMessage({ id: data.id, type: `${data.type}_RESULT`, ...payload }, EXTENSION_ORIGIN);

  switch (data.type) {
    case 'MAILCRAFT_CLOSE':
      setDrawerOpen(false);
      break;
    case 'MAILCRAFT_READ_THREAD':
      reply({ text: extractThreadText() });
      break;
    case 'MAILCRAFT_INSERT': {
      const scoped = activeScope?.isConnected ? activeScope : undefined;
      const ok = fillCompose(data.subject ?? '', data.body ?? '', scoped) || fillCompose(data.subject ?? '', data.body ?? '');
      reply({ ok });
      break;
    }
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setDrawerOpen(false);
});

let scheduled = false;
new MutationObserver(() => {
  if (scheduled) return;
  scheduled = true;
  window.setTimeout(() => {
    scheduled = false;
    scan();
  }, 400);
}).observe(document.body, { childList: true, subtree: true });

scan();
