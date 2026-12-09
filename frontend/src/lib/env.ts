export const isExtension: boolean = typeof chrome !== 'undefined' && Boolean(chrome.runtime?.id);
export const isDrawer: boolean = isExtension && new URLSearchParams(window.location.search).has('drawer');
export const isMac: boolean = /Mac|iPhone|iPad/.test(navigator.platform);
export const modKey: string = isMac ? '⌘' : 'Ctrl';

/** The extension page opened in a full browser tab (used once to grant microphone permission). */
export const isTab: boolean = isExtension && new URLSearchParams(window.location.search).has('tab');
/** Opened by the "Instant reply" button on a Gmail/Outlook thread. */
export const isInstant: boolean = isExtension && new URLSearchParams(window.location.search).has('instant');
