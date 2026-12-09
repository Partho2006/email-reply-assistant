import type { Attachment, ComposeInputs, Draft, Profile, RefineAction, RefineOptions, Settings } from '../types';
import { streamBackend } from './backend';
import { streamMock, streamMockSummary } from './mock';
import { buildGeneratePrompt, buildRefinePrompt, buildSummaryPrompt } from './prompt';

export type LLMRequest =
  | { kind: 'generate'; inputs: ComposeInputs; profile?: Profile; attachments?: Attachment[] }
  | { kind: 'refine'; action: RefineAction; draft: Draft; options?: RefineOptions; profile?: Profile };

/** Streams raw model text for a generate or refine request. */
export async function* streamEmail(
  request: LLMRequest,
  settings: Settings,
  signal: AbortSignal,
): AsyncGenerator<string> {
  if (settings.provider === 'mock') {
    yield* streamMock(request, signal);
    return;
  }

  const { system, prompt } =
    request.kind === 'generate'
      ? buildGeneratePrompt(request.inputs, request.profile, request.attachments)
      : buildRefinePrompt(request.action, request.draft, request.options, request.profile);

  const files =
    request.kind === 'generate'
      ? (request.attachments ?? []).flatMap((a) => (a.data ? [{ mimeType: a.mimeType, data: a.data }] : []))
      : [];

  yield* streamBackend({ system, prompt, signal, baseUrl: settings.backendUrl, attachments: files });
}

/** Streams a plain-text summary (TL;DR, what they want, deadlines, next step) of a received email. */
export async function* streamSummary(email: string, settings: Settings, signal: AbortSignal): AsyncGenerator<string> {
  if (settings.provider === 'mock') {
    yield* streamMockSummary(email, signal);
    return;
  }
  const { system, prompt } = buildSummaryPrompt(email);
  yield* streamBackend({ system, prompt, signal, baseUrl: settings.backendUrl });
}
