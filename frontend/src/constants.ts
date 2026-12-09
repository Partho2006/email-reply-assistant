import type { ComposeInputs, Length, Profile, RefineAction, Settings, Tone } from './types';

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

export const DEFAULT_PROFILE: Profile = {
  enabled: true,
  name: '',
  role: '',
  company: '',
  signature: '',
  styleNotes: '',
  samples: '',
};

export const SAMPLES_LIMIT = 6000;

export const STARTER_TEMPLATES: { id: string; name: string; tone: Tone; length: Length; context: string }[] = [
  { id: 's-meeting', name: 'Meeting request', tone: 'executive', length: 'short', context: '- Request a 30-minute meeting next week\n- Ask which days suit them\n- Mention the topic: ' },
  { id: 's-followup', name: 'Follow up', tone: 'followup', length: 'short', context: '- Follow up on my earlier email\n- Ask for a quick update\n- Topic: ' },
  { id: 's-thanks', name: 'Thank you', tone: 'warm', length: 'short', context: '- Thank them for their time and help\n- Mention what was most useful: ' },
  { id: 's-intro', name: 'Introduction', tone: 'warm', length: 'medium', context: '- Introduce myself briefly\n- Say why I am reaching out\n- Suggest a next step: ' },
  { id: 's-decline', name: 'Polite decline', tone: 'executive', length: 'short', context: '- Thank them for the offer\n- Politely decline\n- Keep the door open for the future' },
  { id: 's-apology', name: 'Apology', tone: 'apologetic', length: 'medium', context: '- Apologize for the issue: \n- Explain what happened in one line\n- Say how I will fix it' },
];

export const REPLY_INTENTS: { id: string; label: string; instruction: string }[] = [
  { id: 'accept', label: 'Accept', instruction: 'Accept the request or proposal. Confirm enthusiastically without inventing details.' },
  { id: 'decline', label: 'Decline politely', instruction: 'Politely decline, thank them, and keep the relationship warm. Do not invent reasons.' },
  { id: 'time', label: 'Ask for more time', instruction: 'Say I need a bit more time and will reply properly soon. Do not promise a specific date.' },
  { id: 'details', label: 'Ask for details', instruction: 'Ask for the specific missing details needed to respond properly. Ask 2 to 3 clear questions.' },
  { id: 'thanks', label: 'Say thanks', instruction: 'Thank them sincerely and briefly acknowledge what they sent or did.' },
  { id: 'received', label: 'Confirm received', instruction: 'Confirm I received the email and will follow up if anything more is needed.' },
];

export const VOICE_LANGS = [
  { code: 'en-IN', label: 'English (India)' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'hi-IN', label: 'हिन्दी' },
  { code: 'bn-IN', label: 'বাংলা' },
];
