import { isDrawer, isExtension } from '../lib/env';
import { extractThreadText, fillCompose } from './domAdapters';

interface BridgeReply {
  type: string;
  id: string;
  ok?: boolean;
  text?: string;
  error?: string;
}

/** Drawer mode: the UI runs in an iframe, so it asks the content script in the parent page to act. */
function requestParent(type: string, payload: Record<string, unknown> = {}): Promise<BridgeReply> {
  return new Promise((resolve, reject) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const timer = window.setTimeout(() => {
      window.removeEventListener('message', onMessage);
      reject(new Error('The page did not respond. Reload the tab and try again.'));
    }, 4000);

    function onMessage(event: MessageEvent<BridgeReply>) {
      if (event.source !== window.parent || event.data?.id !== id) return;
      window.clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      if (event.data.error) reject(new Error(event.data.error));
      else resolve(event.data);
    }

    window.addEventListener('message', onMessage);
    const parentOrigin = window.location.ancestorOrigins?.[0] ?? '*';
    window.parent.postMessage({ type, id, ...payload }, parentOrigin);
  });
}

async function activeTabId(): Promise<number> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error('No active tab found.');
  return tab.id;
}

export async function readCurrentThread(): Promise<string> {
  if (!isExtension) throw new Error('Reading a thread is only available in the Chrome extension.');
  if (isDrawer) return (await requestParent('MAILCRAFT_READ_THREAD')).text ?? '';

  const tabId = await activeTabId();
  try {
    const [injection] = await chrome.scripting.executeScript({ target: { tabId }, func: extractThreadText });
    return (injection?.result as string | undefined) ?? '';
  } catch {
    throw new Error('Mailcraft cannot read this page. Open a Gmail or Outlook message, or select some text.');
  }
}

export async function insertIntoEmail(subject: string, body: string): Promise<boolean> {
  if (!isExtension) return false;
  if (isDrawer) return Boolean((await requestParent('MAILCRAFT_INSERT', { subject, body })).ok);

  const tabId = await activeTabId();
  try {
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId },
      func: fillCompose as (subject: string, body: string) => boolean,
      args: [subject, body],
    });
    return Boolean(injection?.result);
  } catch {
    return false;
  }
}

export function closeDrawer(): void {
  if (isDrawer) window.parent.postMessage({ type: 'MAILCRAFT_CLOSE' }, window.location.ancestorOrigins?.[0] ?? '*');
}
