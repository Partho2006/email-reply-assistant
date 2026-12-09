import { formatDraft } from '../lib/draft';
import type { ComposeInputs, Draft, RefineAction, Tone } from '../types';
import type { LLMRequest } from './index';

const sleep = (ms: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException('Aborted', 'AbortError'));
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });

interface ToneCopy {
  greet: (recipient: string) => string;
  open: string;
  bridge: string;
  close: string;
  signoff: string;
  subjectPrefix: string;
}

const TONE_COPY: Record<Tone, ToneCopy> = {
  executive: {
    greet: (r) => (r ? `Hello ${r},` : 'Hello,'),
    open: 'I am writing with a brief update and a clear ask.',
    bridge: 'In short:',
    close: 'If this works for you, I can move forward right away. Please let me know by end of week.',
    signoff: 'Best regards,',
    subjectPrefix: '',
  },
  warm: {
    greet: (r) => (r ? `Hi ${r},` : 'Hi there,'),
    open: 'Hope your week is going well! I wanted to share a few thoughts.',
    bridge: 'Here is what is on my mind:',
    close: 'I would love to hear what you think, and there is no rush at all.',
    signoff: 'Warmly,',
    subjectPrefix: '',
  },
  sales: {
    greet: (r) => (r ? `Hi ${r},` : 'Hi,'),
    open: 'I will keep this short, because I think there is a real opportunity here.',
    bridge: 'Here is why it matters:',
    close: 'Would a 15-minute call this week make sense? I will bring the specifics.',
    signoff: 'Best,',
    subjectPrefix: '',
  },
  followup: {
    greet: (r) => (r ? `Hi ${r},` : 'Hi,'),
    open: 'Circling back on my earlier note in case it slipped through.',
    bridge: 'To recap:',
    close: 'Could you share a quick update, even a one-liner? Happy to adjust if timing has changed.',
    signoff: 'Thanks,',
    subjectPrefix: 'Following up: ',
  },
  apologetic: {
    greet: (r) => (r ? `Dear ${r},` : 'Hello,'),
    open: 'I want to start by apologizing, and I take responsibility for this.',
    bridge: 'Here is what happened and what I am doing about it:',
    close: 'Again, I am sorry for the inconvenience, and I will make sure it does not happen again.',
    signoff: 'With sincere apologies,',
    subjectPrefix: 'My apologies: ',
  },
};

const sentence = (text: string): string => {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  const capitalised = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return /[.!?]$/.test(capitalised) ? capitalised : `${capitalised}.`;
};

function mockGenerate(inputs: ComposeInputs): string {
  const copy = TONE_COPY[inputs.tone];
  const source = inputs.mode === 'reply' ? inputs.replyInstructions : inputs.context;
  const points = source
    .split('\n')
    .map((line) => line.replace(/^[\s\-*•\d.)]+/, '').trim())
    .filter((line) => line.length > 2 && !/^["']{3}$/.test(line));
  if (points.length === 0) {
    points.push(inputs.mode === 'reply' ? 'Thank you for your email' : 'I wanted to reach out');
  }

  const topic = points[0].split(/\s+/).slice(0, 7).join(' ').replace(/[.!?,;:]+$/, '');
  const subject = inputs.mode === 'reply'
    ? `Re: ${inputs.emailToReply.match(/subject:\s*([^\r\n]+)/i)?.[1]?.trim() || topic}`.slice(0, 70)
    : `${copy.subjectPrefix}${topic.charAt(0).toUpperCase()}${topic.slice(1)}`.slice(0, 70);
  const joined = points.slice(0, 3).map(sentence).join(' ');

  const paragraphs: string[] = [copy.greet(inputs.recipient.trim())];
  if (inputs.mode === 'reply') {
    paragraphs.push(joined);
    paragraphs.push(`${copy.signoff}\n[Your name]`);
    return `Subject: ${subject}\n\n${paragraphs.join('\n\n')}`;
  }
  if (inputs.length === 'short') {
    paragraphs.push(joined, copy.close);
  } else if (inputs.length === 'medium') {
    paragraphs.push(copy.open, `${copy.bridge} ${joined}`, copy.close);
  } else {
    paragraphs.push(copy.open, copy.bridge, points.map((p) => `- ${sentence(p)}`).join('\n'));
    paragraphs.push('Happy to share more detail, walk through next steps, or adjust the approach based on your priorities.', copy.close);
  }
  paragraphs.push(`${copy.signoff}\n[Your name]`);
  return `Subject: ${subject}\n\n${paragraphs.join('\n\n')}`;
}

const FILLER = /\b(just|really|very|quite|kindly|I wanted to|I would like to|I was wondering if|please note that|I am writing to|I hope this email finds you well\.?)\s+/gi;
const CONTRACTIONS: [RegExp, string][] = [
  [/\bI'm\b|\bI’m\b/g, 'I am'], [/\bdon't\b|\bdon’t\b/gi, 'do not'], [/\bcan't\b|\bcan’t\b/gi, 'cannot'],
  [/\bwon't\b|\bwon’t\b/gi, 'will not'], [/\bit's\b|\bit’s\b/gi, 'it is'], [/\bwe'll\b|\bwe’ll\b/gi, 'we will'],
  [/\bI'll\b|\bI’ll\b/g, 'I will'], [/\bthat's\b|\bthat’s\b/gi, 'that is'], [/\bhere's\b|\bhere’s\b/gi, 'here is'],
];

function refineBody(action: Exclude<RefineAction, 'translate' | 'tone'>, body: string): string {
  switch (action) {
    case 'punchier':
      return body.replace(FILLER, '').replace(/ {2,}/g, ' ').replace(/(^|[.!?]\s+)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
    case 'grammar':
      return body
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\s+([,.!?;:])/g, '$1')
        .replace(/\bi\b/g, 'I')
        .replace(/(^|[.!?]\s+)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
    case 'formal': {
      let out = body.replace(/^Hi\b/m, 'Dear').replace(/\bThanks,/g, 'Kind regards,').replace(/\bBest,/g, 'Kind regards,').replace(/\bWarmly,/g, 'Kind regards,');
      for (const [pattern, replacement] of CONTRACTIONS) out = out.replace(pattern, replacement);
      return out.replace(/\bThanks\b/g, 'Thank you');
    }
  }
}

function mockRefine(action: RefineAction, draft: Draft): string {
  if (action === 'tone') {
    throw new Error('Demo mode cannot switch tones. Use the AI backend in Settings.');
  }
  if (action === 'translate') {
    throw new Error('Mock mode cannot translate. Switch to the AI backend in Settings to use Translate.');
  }
  return formatDraft({ subject: draft.subject, body: refineBody(action, draft.body) });
}

export async function* streamMock(request: LLMRequest, signal: AbortSignal): AsyncGenerator<string> {
  await sleep(650, signal);
  const full = request.kind === 'generate' ? mockGenerate(request.inputs) : mockRefine(request.action, request.draft);
  const tokens = full.match(/\s+|[^\s]+/g) ?? [];
  for (let i = 0; i < tokens.length; i += 2) {
    yield tokens.slice(i, i + 2).join('');
    await sleep(18 + Math.random() * 28, signal);
  }
}

export async function* streamMockSummary(email: string, signal: AbortSignal): AsyncGenerator<string> {
  await sleep(500, signal);
  const text = email.replace(/\s+/g, ' ').trim();
  const first = text.match(/[^.!?]+[.!?]/)?.[0]?.trim() ?? text.slice(0, 140);
  const ask = (email.match(/[^.!?\n]*\?/g) ?? []).map((q) => q.trim()).filter(Boolean)[0] ?? 'Nothing specific';
  const dates = email.match(/\b(?:today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2})\b/gi);
  const out = `TL;DR: ${first}\nThey want: ${ask}\nDeadlines: ${dates ? [...new Set(dates.map((d) => d.toLowerCase()))].join(', ') : 'None'}\nSuggested next step: Reply to confirm or ask for any missing details.`;
  for (const token of out.match(/\s+|[^\s]+/g) ?? []) {
    yield token;
    await sleep(12, signal);
  }
}
