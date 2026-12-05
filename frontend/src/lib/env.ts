export const isExtension: boolean = typeof chrome !== 'undefined' && Boolean(chrome.runtime?.id);
export const isDrawer: boolean = isExtension && new URLSearchParams(window.location.search).has('drawer');
export const isMac: boolean = /Mac|iPhone|iPad/.test(navigator.platform);
export const modKey: string = isMac ? '⌘' : 'Ctrl';
