export const ADMIN_PIN_STORAGE_KEY = 'fadetheblade_admin_pin';
export const ADMIN_SESSION_KEY = 'fadetheblade_admin_session';
export const ADMIN_LOCKOUT_KEY = 'fadetheblade_admin_lockout';

export const DEFAULT_ADMIN_PIN = '1234';
export const MAX_FAILED_ATTEMPTS = 3;
export const LOCKOUT_DURATION_MS = 30_000;

export interface LockoutState {
  failedAttempts: number;
  lockedUntil: number | null;
}

/**
 * Deterministic lightweight PIN digest (works synchronously in browser & Node tests)
 * so the raw PIN string is never stored plainly in localStorage.
 */
export function hashPin(pin: string): string {
  const salted = `fadetheblade::v1::${pin.trim()}`;
  let h1 = 0xdeadbeef ^ salted.length;
  let h2 = 0x41c6ce57 ^ salted.length;
  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const part1 = (h2 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h1 >>> 0).toString(16).padStart(8, '0');
  return `pin_${part1}${part2}`;
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{4}$/.test(pin.trim());
}

export function getStoredPinHash(): string {
  if (typeof window === 'undefined' || !window.localStorage) {
    return hashPin(DEFAULT_ADMIN_PIN);
  }
  try {
    const stored = window.localStorage.getItem(ADMIN_PIN_STORAGE_KEY);
    if (!stored) {
      const initialHash = hashPin(DEFAULT_ADMIN_PIN);
      window.localStorage.setItem(ADMIN_PIN_STORAGE_KEY, initialHash);
      return initialHash;
    }
    return stored;
  } catch {
    return hashPin(DEFAULT_ADMIN_PIN);
  }
}

export function setStoredPin(newPin: string): boolean {
  if (!isValidPinFormat(newPin)) return false;
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    window.localStorage.setItem(ADMIN_PIN_STORAGE_KEY, hashPin(newPin));
    return true;
  } catch {
    return false;
  }
}

export function verifyPinMatch(enteredPin: string, storedHash: string): boolean {
  if (!isValidPinFormat(enteredPin)) return false;
  // Support direct match if someone manually seeded a plain 4-digit PIN in localStorage
  if (isValidPinFormat(storedHash)) {
    return enteredPin.trim() === storedHash.trim();
  }
  return hashPin(enteredPin) === storedHash;
}

export function getLockoutState(): LockoutState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { failedAttempts: 0, lockedUntil: null };
  }
  try {
    const raw = window.localStorage.getItem(ADMIN_LOCKOUT_KEY);
    if (!raw) return { failedAttempts: 0, lockedUntil: null };
    const parsed = JSON.parse(raw);
    return {
      failedAttempts: typeof parsed.failedAttempts === 'number' ? parsed.failedAttempts : 0,
      lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : null,
    };
  } catch {
    return { failedAttempts: 0, lockedUntil: null };
  }
}

export function saveLockoutState(state: LockoutState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(ADMIN_LOCKOUT_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getRemainingLockoutSeconds(state: LockoutState, nowMs: number = Date.now()): number {
  if (!state.lockedUntil) return 0;
  const diff = state.lockedUntil - nowMs;
  if (diff <= 0) return 0;
  return Math.ceil(diff / 1000);
}

/**
 * Pure attempt evaluator for brute-force protection.
 */
export function evaluatePinAttempt(
  enteredPin: string,
  storedHash: string,
  currentLockout: LockoutState,
  nowMs: number = Date.now()
): {
  success: boolean;
  nextLockout: LockoutState;
  lockedSeconds: number;
  error?: string;
} {
  const activeLockSec = getRemainingLockoutSeconds(currentLockout, nowMs);
  if (activeLockSec > 0) {
    return {
      success: false,
      nextLockout: currentLockout,
      lockedSeconds: activeLockSec,
      error: `Too many attempts. Locked for ${activeLockSec}s`,
    };
  }

  // Expired lockout resets counter cleanly
  const baseAttempts = currentLockout.lockedUntil ? 0 : currentLockout.failedAttempts;

  if (verifyPinMatch(enteredPin, storedHash)) {
    return {
      success: true,
      nextLockout: { failedAttempts: 0, lockedUntil: null },
      lockedSeconds: 0,
    };
  }

  const nextFailed = baseAttempts + 1;
  if (nextFailed >= MAX_FAILED_ATTEMPTS) {
    const lockedUntil = nowMs + LOCKOUT_DURATION_MS;
    const lockedSeconds = Math.ceil(LOCKOUT_DURATION_MS / 1000);
    return {
      success: false,
      nextLockout: { failedAttempts: nextFailed, lockedUntil },
      lockedSeconds,
      error: `Too many attempts. Locked for ${lockedSeconds}s`,
    };
  }

  const attemptsLeft = MAX_FAILED_ATTEMPTS - nextFailed;
  return {
    success: false,
    nextLockout: { failedAttempts: nextFailed, lockedUntil: null },
    lockedSeconds: 0,
    error: `Incorrect PIN. ${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} remaining.`,
  };
}

export function isAdminSessionActive(): boolean {
  if (typeof window === 'undefined' || !window.sessionStorage) return false;
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === 'authenticated';
  } catch {
    return false;
  }
}

export function setAdminSessionActive(active: boolean): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    if (active) {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, 'authenticated');
    } else {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
