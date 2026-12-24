import type { ReminderLogEntry } from '../utils/reminderLogic';

const REMINDER_LOGS_KEY = 'fadetheblade_reminder_logs_v1';
const REMINDER_ENABLED_KEY = 'fadetheblade_reminder_auto_enabled_v1';

function readLogs(): ReminderLogEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(REMINDER_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLogs(logs: ReminderLogEntry[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(REMINDER_LOGS_KEY, JSON.stringify(logs));
  } catch {
    // Ignore storage quota errors
  }
}

let logsCache: ReminderLogEntry[] = readLogs();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

export const reminderStore = {
  getLogs: (): ReminderLogEntry[] => logsCache,
  appendLogs: (entries: ReminderLogEntry[]) => {
    if (entries.length === 0) return;
    const existingIds = new Set(logsCache.map((l) => l.bookingId));
    const uniqueNew = entries.filter((e) => !existingIds.has(e.bookingId));
    if (uniqueNew.length === 0) return;
    logsCache = [...uniqueNew, ...logsCache];
    writeLogs(logsCache);
    notify();
  },
  clearLogs: () => {
    logsCache = [];
    writeLogs([]);
    notify();
  },
  isAutoEnabled: (): boolean => {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    try {
      const raw = window.localStorage.getItem(REMINDER_ENABLED_KEY);
      if (raw === null) return true;
      return raw === 'true';
    } catch {
      return true;
    }
  },
  setAutoEnabled: (enabled: boolean) => {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(REMINDER_ENABLED_KEY, String(enabled));
      notify();
    } catch {
      // Ignore storage errors
    }
  },
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
