import { readHttpError, readSSE } from './sse';

export interface StreamParams {
  system: string;
  prompt: string;
  signal: AbortSignal;
  attachments?: { mimeType: string; data: string }[];
}

export interface BackendParams extends StreamParams {
  baseUrl: string;
}

export const backendEndpoint = (baseUrl: string, path: string): string =>
  `${baseUrl.trim().replace(/\/+$/, '')}${path}`;

/**
 * Streams text from the Spring Boot backend. The browser never sees or sends an API key:
 * the backend reads GEMINI_API_KEY from its own .env file.
 */
export async function* streamBackend(p: BackendParams): AsyncGenerator<string> {
  let res: Response;
  try {
    res = await fetch(backendEndpoint(p.baseUrl, '/api/generate'), {
      method: 'POST',
      signal: p.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ system: p.system, prompt: p.prompt, attachments: p.attachments?.length ? p.attachments : undefined }),
    });
  } catch (error) {
    if (p.signal.aborted) throw error;
    throw new Error(`Cannot reach the backend at ${p.baseUrl}. Start it with "mvn spring-boot:run" in the backend folder.`);
  }
  if (!res.ok) throw new Error(await readHttpError(res));

  for await (const message of readSSE(res)) {
    if (message.event === 'error') {
      const { message: text } = JSON.parse(message.data) as { message?: string };
      throw new Error(text ?? 'The backend reported an error.');
    }
    if (message.event === 'done') return;
    const { text } = JSON.parse(message.data) as { text?: string };
    if (text) yield text;
  }
}
