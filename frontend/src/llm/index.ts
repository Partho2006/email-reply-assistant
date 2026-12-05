import type { ComposeInputs, Draft, RefineAction, Settings } from '../types';
import { streamBackend } from './backend';
import { streamMock } from './mock';
import { buildGeneratePrompt, buildRefinePrompt } from './prompt';

export type LLMRequest =
  | { kind: 'generate'; inputs: ComposeInputs }
  | { kind: 'refine'; action: RefineAction; draft: Draft; language?: string };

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
      ? buildGeneratePrompt(request.inputs)
      : buildRefinePrompt(request.action, request.draft, request.language);

  yield* streamBackend({ system, prompt, signal, baseUrl: settings.backendUrl });
}
