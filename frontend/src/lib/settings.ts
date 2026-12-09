import { DEFAULT_SETTINGS, SETTINGS_VERSION } from '../constants';
import type { Settings } from '../types';

/** Older saves (browser-side keys, Demo default) are reset to the AI backend; the URL is kept. */
export function normalizeSettings(saved: Partial<Settings> | undefined): Settings {
  if (saved && saved.version === SETTINGS_VERSION) return { ...DEFAULT_SETTINGS, ...saved };
  return { ...DEFAULT_SETTINGS, backendUrl: saved?.backendUrl || DEFAULT_SETTINGS.backendUrl };
}
