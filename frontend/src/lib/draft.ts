import type { Draft } from '../types';

export const EMPTY_DRAFT: Draft = { subject: '', body: '' };

/** Parses "Subject: ...\n\nBody" text, tolerating partial streamed input. */
export function parseDraft(raw: string): Draft {
  const trimmed = raw.trimStart();
  if (trimmed.length < 8 && 'subject:'.startsWith(trimmed.toLowerCase())) return EMPTY_DRAFT;

  const match = trimmed.match(/^subject:[ \t]*([^\r\n]*)(\r?\n)?/i);
  if (!match) return { subject: '', body: trimmed };

  const body = trimmed.slice(match[0].length).replace(/^(\r?\n)+/, '');
  return { subject: match[1].trim(), body };
}

export function finalizeDraft(raw: string): Draft {
  const draft = parseDraft(raw);
  return { subject: draft.subject.trim(), body: draft.body.replace(/\s+$/, '') };
}

export const formatDraft = (draft: Draft): string =>
  draft.subject ? `Subject: ${draft.subject}\n\n${draft.body}` : draft.body;
