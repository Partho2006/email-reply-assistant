/**
 * Gmail / Outlook Web DOM adapters.
 * Both functions are SELF-CONTAINED on purpose: the popup serialises them into the page with
 * chrome.scripting.executeScript, so they must not reference anything outside their own body.
 * All selectors live here, so a Gmail or Outlook markup change is a one-file fix.
 */

export function extractThreadText(): string {
  const limit = 12000;
  const selected = window.getSelection()?.toString().trim() ?? '';
  if (selected.length > 20) return selected.slice(-limit);

  const selectors = [
    'div.a3s.aiL',
    'div.a3s',
    '#UniqueMessageBody',
    'div[aria-label="Message body"][role="document"]',
    'div[role="document"][aria-label^="Message body"]',
    'div[data-message-id]',
  ];

  const messages: string[] = [];
  for (const selector of selectors) {
    document.querySelectorAll<HTMLElement>(selector).forEach((node) => {
      const text = (node.innerText || '').trim();
      if (text && !messages.includes(text)) messages.push(text);
    });
    if (messages.length > 0) break;
  }
  if (messages.length === 0) return '';

  const subject = document.querySelector('h2.hP')?.textContent?.trim() ?? '';
  const joined = messages.slice(-5).join('\n\n---\n\n');
  return ((subject ? `Subject: ${subject}\n\n` : '') + joined).slice(-limit);
}

export function fillCompose(subject: string, body: string, scope?: ParentNode): boolean {
  const root: ParentNode = scope ?? document;

  const pick = <T extends Element>(selectors: string[]): T | null => {
    for (const selector of selectors) {
      const found = Array.from(root.querySelectorAll<T>(selector));
      if (found.length > 0) return found[found.length - 1];
    }
    return null;
  };

  const subjectEl = pick<HTMLInputElement>([
    'input[name="subjectbox"]',
    'input[aria-label="Add a subject"]',
    'input[aria-label="Subject"]',
    'input[placeholder*="subject" i]',
  ]);
  const bodyEl = pick<HTMLElement>([
    'div[aria-label="Message Body"][contenteditable="true"]',
    'div[role="textbox"][g_editable="true"]',
    'div[role="textbox"][aria-label^="Message body"]',
    'div[aria-label^="Message body"][contenteditable="true"]',
    'div[contenteditable="true"][role="textbox"]',
  ]);

  let filled = false;

  if (subjectEl && subject) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    if (setter) setter.call(subjectEl, subject);
    else subjectEl.value = subject;
    subjectEl.dispatchEvent(new Event('input', { bubbles: true }));
    subjectEl.dispatchEvent(new Event('change', { bubbles: true }));
    filled = true;
  }

  if (bodyEl && body) {
    const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const html = body
      .split(/\r?\n/)
      .map((line) => (line.length > 0 ? `<div>${escape(line)}</div>` : '<div><br></div>'))
      .join('');

    bodyEl.focus();
    const range = document.createRange();
    range.selectNodeContents(bodyEl);
    range.collapse(true);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);

    if (!document.execCommand('insertHTML', false, html)) {
      bodyEl.insertAdjacentHTML('afterbegin', html);
      bodyEl.dispatchEvent(new InputEvent('input', { bubbles: true }));
    }
    filled = true;
  }

  return filled;
}
