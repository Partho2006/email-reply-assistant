export type Tone = 'executive' | 'warm' | 'sales' | 'followup' | 'apologetic';
export type Length = 'short' | 'medium' | 'detailed';
export type RefineAction = 'punchier' | 'grammar' | 'translate' | 'formal' | 'tone';
export type RewriteAction = 'grammar' | 'punchier' | 'formal' | 'friendly';
export type Provider = 'backend' | 'mock';
export type Status = 'idle' | 'thinking' | 'streaming' | 'done' | 'error';
export type Tab = 'compose' | 'refine' | 'history';
export type ComposeMode = 'compose' | 'reply';

export interface ComposeInputs {
  mode: ComposeMode;
  context: string;
  emailToReply: string;
  replyInstructions: string;
  tone: Tone;
  length: Length;
  recipient: string;
}

export interface Draft {
  subject: string;
  body: string;
}

export interface HistoryItem {
  id: string;
  createdAt: number;
  inputs: ComposeInputs;
  draft: Draft;
}

export interface Template {
  id: string;
  name: string;
  inputs: ComposeInputs;
}

export interface Settings {
  provider: Provider;
  backendUrl: string;
  version: number;
}

export interface RefineOptions {
  language?: string;
  tone?: Tone;
}

export interface Profile {
  enabled: boolean;
  name: string;
  role: string;
  company: string;
  signature: string;
  styleNotes: string;
  samples: string;
}

/** A source document for Document-to-email. Binary files carry base64 `data`; text files carry `text`. */
export interface Attachment {
  name: string;
  mimeType: string;
  data?: string;
  text?: string;
}
