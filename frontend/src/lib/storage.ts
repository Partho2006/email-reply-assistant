import { isExtension } from './env';

export async function readKey<T>(key: string, fallback: T): Promise<T> {
  try {
    if (isExtension) {
      const result = await chrome.storage.local.get(key);
      return (result[key] as T | undefined) ?? fallback;
    }
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function writeKey<T>(key: string, value: T): Promise<void> {
  try {
    if (isExtension) {
      await chrome.storage.local.set({ [key]: value });
      return;
    }
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked; the app keeps working from memory.
  }
}
