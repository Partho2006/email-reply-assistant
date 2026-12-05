import type { ComposeInputs, Length, RefineAction, Settings, Tone } from './types';

export const TONES: { id: Tone; label: string; guide: string }[] = [
  { id: 'executive', label: 'Executive & Concise', guide: 'Direct, confident and brief. Lead with the point and the ask. No filler or pleasantries beyond a greeting.' },
  { id: 'warm', label: 'Warm & Friendly', guide: 'Personable and upbeat, like writing to someone you like working with. Natural contractions are fine.' },
  { id: 'sales', label: 'Persuasive Sales', guide: 'Benefit-led and specific, with one clear call to action. Create momentum without sounding pushy or using hype.' },
  { id: 'followup', label: 'Follow-Up Nudge', guide: 'Polite and low-pressure, acknowledges the sender is busy, restates the ask in one line and makes replying easy.' },
  { id: 'apologetic', label: 'Apologetic', guide: 'Sincere and accountable. Own the issue plainly, explain only what is useful, and state what happens next.' },
];

export const LENGTHS: { id: Length; label: string; guide: string }[] = [
  { id: 'short', label: 'Short', guide: '50 to 90 words' },
  { id: 'medium', label: 'Medium', guide: '110 to 180 words' },
  { id: 'detailed', label: 'Detailed', guide: '200 to 320 words, organised in short paragraphs' },
];

export const REFINES: { id: RefineAction; label: string }[] = [
  { id: 'punchier', label: 'Make it punchier' },
  { id: 'grammar', label: 'Fix grammar' },
  { id: 'translate', label: 'Translate' },
  { id: 'formal', label: 'More formal' },
];

export const LANGUAGES = ['Spanish', 'French', 'German', 'Hindi', 'Bengali', 'Japanese'];

export const RECIPIENT_SUGGESTIONS = ['Hiring Manager', 'Client', 'VC Investor', 'Colleague'];

export const DEFAULT_INPUTS: ComposeInputs = {
  mode: 'compose',
  context: '',
  emailToReply: '',
  replyInstructions: '',
  tone: 'executive',
  length: 'medium',
  recipient: '',
};

export const SETTINGS_VERSION = 2;

export const DEFAULT_SETTINGS: Settings = {
  provider: 'backend',
  backendUrl: 'http://localhost:8080',
  version: SETTINGS_VERSION,
};

export const HISTORY_LIMIT = 30;
