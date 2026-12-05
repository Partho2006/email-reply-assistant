export interface SSEMessage {
  event: string;
  data: string;
}

function parseBlock(block: string): SSEMessage | null {
  let event = 'message';
  const data: string[] = [];
  for (const line of block.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
  }
  return data.length ? { event, data: data.join('\n') } : null;
}

/** Reads a streaming fetch Response (ReadableStream) as Server-Sent Events. */
export async function* readSSE(res: Response): AsyncGenerator<SSEMessage> {
  if (!res.body) throw new Error('This browser or server did not provide a streaming response.');
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer = (buffer + decoder.decode(value, { stream: true })).replace(/\r\n/g, '\n');
      let idx: number;
      while ((idx = buffer.indexOf('\n\n')) !== -1) {
        const message = parseBlock(buffer.slice(0, idx));
        buffer = buffer.slice(idx + 2);
        if (message) yield message;
      }
    }
    const rest = parseBlock(buffer.trim());
    if (rest) yield rest;
  } finally {
    reader.releaseLock();
  }
}

export async function readHttpError(res: Response): Promise<string> {
  const text = await res.text().catch(() => '');
  try {
    const json = JSON.parse(text) as { error?: { message?: string } | string; message?: string };
    const message = typeof json.error === 'string' ? json.error : json.error?.message ?? json.message;
    if (message) return message;
  } catch {
    // not JSON
  }
  if (res.status === 401 || res.status === 403) return 'The API key was rejected. Check it in Settings.';
  if (res.status === 429) return 'Rate limit reached. Wait a moment and try again.';
  return `Request failed (HTTP ${res.status}).`;
}
