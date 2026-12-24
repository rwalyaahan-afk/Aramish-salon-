export interface SalonSettings {
  isShopClosed: boolean;
  closedMessage: string;
}

const SETTINGS_STORAGE_KEY = 'fadetheblade_salon_settings_v1';

const DEFAULT_SETTINGS: SalonSettings = {
  isShopClosed: false,
  closedMessage:
    'Online bookings are temporarily paused while the salon is closed. Please check back soon or reach out on WhatsApp.',
};

function readSettings(): SalonSettings {
  if (typeof window === 'undefined' || !window.localStorage) {
    return DEFAULT_SETTINGS;
  }
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      isShopClosed: Boolean(parsed.isShopClosed),
      closedMessage:
        typeof parsed.closedMessage === 'string' && parsed.closedMessage.trim()
          ? parsed.closedMessage
          : DEFAULT_SETTINGS.closedMessage,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function writeSettings(settings: SalonSettings): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

let cache: SalonSettings = readSettings();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === SETTINGS_STORAGE_KEY) {
      cache = readSettings();
      notify();
    }
  });
}

export const salonSettingsStore = {
  get: (): SalonSettings => cache,
  update: (partial: Partial<SalonSettings>) => {
    cache = { ...cache, ...partial };
    writeSettings(cache);
    notify();
  },
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
