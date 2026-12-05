export type Tone = 'executive' | 'warm' | 'sales' | 'followup' | 'apologetic';
export type Length = 'short' | 'medium' | 'detailed';
export type RefineAction = 'punchier' | 'grammar' | 'translate' | 'formal';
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
