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

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function ensureDrawer(): void {
  if (drawerHost) return;
  drawerHost = document.createElement('div');
  drawerHost.id = 'mailcraft-drawer-host';
  const shadow = drawerHost.attachShadow({ mode: 'open' });
  shadow.innerHTML = `<style>${DRAWER_CSS}</style><aside class="drawer" aria-label="Mailcraft"><iframe title="Mailcraft" allow="clipboard-write; microphone"></iframe></aside>`;
  drawerFrame = shadow.querySelector('iframe');
  if (drawerFrame) drawerFrame.src = chrome.runtime.getURL('popup.html?drawer=1');
  document.documentElement.appendChild(drawerHost);
}

function setDrawerOpen(open: boolean, instant = false): void {
  ensureDrawer();
  if (open && drawerFrame) {
    // A fresh load starts the one-click "Instant reply" flow; a normal open resets back to the plain UI.
    const wanted = chrome.runtime.getURL(instant ? `popup.html?drawer=1&instant=1&t=${Date.now()}` : 'popup.html?drawer=1');
    if (instant || drawerFrame.src.includes('instant=1')) drawerFrame.src = wanted;
  }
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

const FAB_CSS = TRIGGER_CSS + ` button { padding: 9px 14px 9px 11px; font-size: 13px; }`;
let fabHost: HTMLElement | null = null;

function updateFab(): void {
  const viewingThread = Boolean(document.querySelector('div.a3s, #UniqueMessageBody'));
  const show = viewingThread && findComposeRoots().length === 0;
  if (show && !fabHost) {
    fabHost = document.createElement('div');
    fabHost.style.cssText = 'position:fixed;right:24px;bottom:24px;z-index:2147483000;';
    const shadow = fabHost.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>${FAB_CSS}</style><button type="button" aria-label="Instant reply with Mailcraft">${SPARK}Instant reply</button>`;
    shadow.querySelector('button')?.addEventListener('click', () => setDrawerOpen(true, true));
    document.documentElement.appendChild(fabHost);
  } else if (!show && fabHost) {
    fabHost.remove();
    fabHost = null;
  }
}

function scan(): void {
  findComposeRoots().forEach(attachTrigger);
  updateFab();
}

/* ---------- Select text -> Rewrite ---------- */

const REWRITES: { id: string; label: string }[] = [
  { id: 'grammar', label: 'Fix grammar' },
  { id: 'punchier', label: 'Punchier' },
  { id: 'formal', label: 'Formal' },
  { id: 'friendly', label: 'Friendly' },
];

interface Picked {
  text: string;
  rect: DOMRect;
  field: HTMLInputElement | HTMLTextAreaElement | null;
  start: number;
  end: number;
  range: Range | null;
}

const BAR_CSS = `
  :host { all: initial; }
  .bar { display: flex; gap: 2px; align-items: center; padding: 4px; max-width: 340px; border-radius: 10px; font: 500 12px/1.3 Inter, system-ui, sans-serif;
    color: #F8FAFC; background: rgba(20,21,25,.96); border: 1px solid rgba(255,255,255,.12); box-shadow: 0 12px 32px rgba(0,0,0,.45); }
  button { all: unset; box-sizing: border-box; cursor: pointer; padding: 6px 9px; border-radius: 7px; color: #E2E8F0; white-space: nowrap; }
  button:hover { background: rgba(99,102,241,.35); color: #fff; }
  .note { padding: 6px 10px; color: #CBD5E1; }
  .err { color: #FDA4AF; white-space: normal; }
  .result { display: flex; flex-direction: column; gap: 6px; padding: 8px; max-width: 320px; white-space: pre-wrap; }
`;

let barHost: HTMLElement | null = null;
let picked: Picked | null = null;

function hideBar(): void {
  barHost?.remove();
  barHost = null;
  picked = null;
}

function readSelection(): Picked | null {
  const el = document.activeElement;
  if ((el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) && el.selectionStart !== null && el.selectionEnd !== null && el.selectionEnd > el.selectionStart) {
    return { text: el.value.slice(el.selectionStart, el.selectionEnd), rect: el.getBoundingClientRect(), field: el, start: el.selectionStart, end: el.selectionEnd, range: null };
  }
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0).cloneRange();
  return { text: selection.toString(), rect: range.getBoundingClientRect(), field: null, start: 0, end: 0, range };
}

function renderBar(html: string, bind: (root: ShadowRoot) => void): void {
  if (!barHost || !picked) return;
  const shadow = barHost.shadowRoot as ShadowRoot;
  shadow.innerHTML = `<style>${BAR_CSS}</style>${html}`;
  bind(shadow);
}

function showActions(): void {
  renderBar(
    `<div class="bar">${REWRITES.map((r) => `<button type="button" data-a="${r.id}">${r.label}</button>`).join('')}</div>`,
    (root) =>
      root.querySelectorAll<HTMLButtonElement>('button[data-a]').forEach((button) =>
        button.addEventListener('click', () => void runRewrite(button.dataset.a as string)),
      ),
  );
}

function isEditable(range: Range | null): HTMLElement | null {
  const node = range?.commonAncestorContainer;
  const element = node instanceof HTMLElement ? node : node?.parentElement;
  return element?.closest<HTMLElement>('[contenteditable="true"], [contenteditable=""]') ?? null;
}

function applyResult(text: string): boolean {
  if (!picked) return false;
  if (picked.field) {
    picked.field.focus();
    picked.field.setRangeText(text, picked.start, picked.end, 'select');
    picked.field.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }
  const editable = isEditable(picked.range);
  if (!editable || !picked.range) return false;
  editable.focus();
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(picked.range);
  return document.execCommand('insertText', false, text);
}

async function runRewrite(action: string): Promise<void> {
  if (!picked) return;
  const source = picked.text;
  renderBar('<div class="bar"><span class="note">Rewriting…</span></div>', () => undefined);
  let response: { text?: string; error?: string } | undefined;
  try {
    response = (await chrome.runtime.sendMessage({ type: 'MAILCRAFT_REWRITE', action, text: source })) as { text?: string; error?: string } | undefined;
  } catch {
    response = { error: 'Mailcraft was updated. Reload this tab and try again.' };
  }
  if (!picked) return;
  if (!response || response.error || !response.text) {
    renderBar(`<div class="bar"><span class="note err"></span></div>`, (root) => {
      const note = root.querySelector('.err');
      if (note) note.textContent = response?.error ?? 'No response from Mailcraft. Is the backend running?';
    });
    return;
  }
  const text = response.text;
  if (applyResult(text)) {
    hideBar();
    return;
  }
  renderBar(`<div class="bar result"><div class="out"></div><button type="button" class="copy">Copy</button></div>`, (root) => {
    const out = root.querySelector('.out');
    if (out) out.textContent = text;
    root.querySelector('.copy')?.addEventListener('click', () => {
      void navigator.clipboard.writeText(text).then(hideBar);
    });
  });
}

function maybeShowBar(event: Event): void {
  if (event.composedPath().some((node) => node === barHost || node === drawerHost)) return;
  const found = readSelection();
  if (!found || found.text.trim().length < 15 || found.text.length > 4000) {
    hideBar();
    return;
  }
  hideBar();
  picked = found;
  barHost = document.createElement('div');
  barHost.attachShadow({ mode: 'open' });
  const top = found.rect.top > 56 ? found.rect.top - 48 : found.rect.bottom + 8;
  const left = Math.min(Math.max(found.rect.left, 8), window.innerWidth - 360);
  barHost.style.cssText = `position:fixed;top:${Math.max(top, 8)}px;left:${left}px;z-index:2147483645;`;
  // Keep the page selection alive when the toolbar is clicked.
  barHost.addEventListener('mousedown', (e) => e.preventDefault());
  document.documentElement.appendChild(barHost);
  showActions();
}

document.addEventListener('mouseup', (event) => window.setTimeout(() => maybeShowBar(event), 20));
document.addEventListener('keyup', (event) => {
  if (event.shiftKey) window.setTimeout(() => maybeShowBar(event), 20);
});
document.addEventListener('mousedown', (event) => {
  if (!event.composedPath().includes(barHost as EventTarget)) hideBar();
});
window.addEventListener('scroll', hideBar, { passive: true, capture: true });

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
      void insertWithReplyFallback(data.subject ?? '', data.body ?? '').then((ok) => reply({ ok }));
      break;
    }
  }
});

/** Fills the open compose box; if none is open, clicks Gmail/Outlook's Reply button first (best effort). */
async function insertWithReplyFallback(subject: string, body: string): Promise<boolean> {
  const scoped = activeScope?.isConnected ? activeScope : undefined;
  if (fillCompose(subject, body, scoped) || fillCompose(subject, body)) return true;
  const replyButton = document.querySelector<HTMLElement>('span.ams.bkH, button[aria-label="Reply"], div[role="button"][aria-label="Reply"]');
  if (!replyButton) return false;
  replyButton.click();
  await sleep(1000);
  return fillCompose(subject, body);
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    setDrawerOpen(false);
    hideBar();
  }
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
