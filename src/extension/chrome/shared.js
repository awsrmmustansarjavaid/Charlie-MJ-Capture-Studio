// Settings shared by the popup, options page and background service worker.
export const DEFAULTS = {
  defaultMode: 'visible',
  theme: 'dark',
  notify: true,
  format: 'png',
  quality: 92,
  saveFolder: 'Charlie-MJ-Capture-Studio',
  filenameTemplate: '{title}-{mode}-{date}-{time}',
  saveAs: false,
  showAfter: false,
  scrollDelay: 700,
  overlap: 80,
  maxHeight: 60000,
  hideSticky: 'smart',
  loadLazy: true,
  infiniteLimit: 10,
  customToBottomDefault: false,
  historyMax: 100
};

export async function getSettings() {
  const stored = await chrome.storage.local.get(DEFAULTS);
  return { ...DEFAULTS, ...stored };
}

export function applyTheme(theme) {
  const dark = theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}
