import { streamBackend } from '../llm/backend';
import { buildRewritePrompt } from '../llm/prompt';
import { normalizeSettings } from '../lib/settings';
import type { RewriteAction, Settings } from '../types';

interface RewriteMessage {
  type: 'MAILCRAFT_REWRITE';
  action: RewriteAction;
  text: string;
}

/**
 * Select-text rewrite runs here, not in the page: the service worker may call the backend
 * (host_permissions) while a content script would be blocked by Gmail's origin (CORS).
 */
async function rewrite(message: RewriteMessage): Promise<{ text?: string; error?: string }> {
  const stored = await chrome.storage.local.get('mc:settings');
  const settings = normalizeSettings(stored['mc:settings'] as Partial<Settings> | undefined);
  if (settings.provider === 'mock') return { error: 'Demo mode cannot rewrite. Switch to the AI backend in Mailcraft settings.' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const { system, prompt } = buildRewritePrompt(message.action, message.text);
    let out = '';
    for await (const chunk of streamBackend({ system, prompt, signal: controller.signal, baseUrl: settings.backendUrl })) out += chunk;
    const text = out.trim();
    return text ? { text } : { error: 'The AI returned nothing. Try again.' };
  } catch (e) {
    return { error: controller.signal.aborted ? 'The AI took too long. Try again.' : e instanceof Error ? e.message : 'Rewrite failed.' };
  } finally {
    clearTimeout(timer);
  }
}

chrome.runtime.onMessage.addListener((message: RewriteMessage, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || message?.type !== 'MAILCRAFT_REWRITE') return false;
  void rewrite(message).then(sendResponse);
  return true;
});
