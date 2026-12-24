import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Delete, Lock, ShieldAlert } from 'lucide-react';
import {
  evaluatePinAttempt,
  getLockoutState,
  getRemainingLockoutSeconds,
  getStoredPinHash,
  saveLockoutState,
} from '../../utils/adminAuth';

interface PinLockScreenProps {
  onUnlocked: () => void;
  onExitToCustomerApp: () => void;
}

export function PinLockScreen({ onUnlocked, onExitToCustomerApp }: PinLockScreenProps) {
  const [pin, setPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [lockSeconds, setLockSeconds] = useState<number>(() =>
    getRemainingLockoutSeconds(getLockoutState())
  );

  // Live countdown ticker during brute-force lockout
  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = window.setInterval(() => {
      const remaining = getRemainingLockoutSeconds(getLockoutState());
      setLockSeconds(remaining);
      if (remaining > 0) {
        setErrorMsg(`Too many attempts. Locked for ${remaining}s`);
      } else {
        setErrorMsg('');
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [lockSeconds]);

  const submitPin = useCallback(
    (candidate: string) => {
      const storedHash = getStoredPinHash();
      const lockoutState = getLockoutState();
      const result = evaluatePinAttempt(candidate, storedHash, lockoutState);

      saveLockoutState(result.nextLockout);

      if (result.success) {
        setPin('');
        setErrorMsg('');
        setLockSeconds(0);
        onUnlocked();
        return;
      }

      setPin('');
      setLockSeconds(result.lockedSeconds);
      setErrorMsg(result.error ?? 'Incorrect PIN.');
    },
    [onUnlocked]
  );

  const appendDigit = useCallback(
    (digit: string) => {
      if (lockSeconds > 0) return;
      setErrorMsg('');
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          window.setTimeout(() => submitPin(next), 90);
        }
        return next;
      });
    },
    [lockSeconds, submitPin]
  );

  const handleBackspace = useCallback(() => {
    if (lockSeconds > 0) return;
    setPin((prev) => prev.slice(0, -1));
  }, [lockSeconds]);

  const handleClear = useCallback(() => {
    if (lockSeconds > 0) return;
    setPin('');
    setErrorMsg('');
  }, [lockSeconds]);

  // Full keyboard support for desktop/laptop entry
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^\d$/.test(event.key)) {
        event.preventDefault();
        appendDigit(event.key);
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        handleBackspace();
      } else if (event.key === 'Escape' || event.key === 'Delete') {
        event.preventDefault();
        handleClear();
      } else if (event.key === 'Enter' && pin.length === 4) {
        event.preventDefault();
        submitPin(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appendDigit, handleBackspace, handleClear, pin, submitPin]);

  const isLocked = lockSeconds > 0;
  const displayError = isLocked ? `Too many attempts. Locked for ${lockSeconds}s` : errorMsg;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#090909] px-4 py-10 text-[#F5F5F0]">
      <div className="w-full max-w-sm">
        <button
          type="button"
          onClick={onExitToCustomerApp}
          className="mb-8 inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-[#A6A298] transition-colors hover:text-[#F5F5F0]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Return to Booking Site
        </button>

        <div className="rounded-2xl border border-[#F5F5F0]/10 bg-[#141414] p-7 shadow-2xl shadow-black/70">
          <div className="flex flex-col items-center text-center">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-full border ${
                isLocked
                  ? 'border-[#E06C65]/50 bg-[#E06C65]/10 text-[#E06C65]'
                  : 'border-[#C9A24B]/40 bg-[#0D0D0D] text-[#C9A24B]'
              }`}
            >
              {isLocked ? (
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Lock className="h-5 w-5" aria-hidden="true" />
              )}
            </div>

            <p className="font-display mt-4 text-lg font-semibold tracking-[0.14em] text-[#C9A24B]">
              AARAMISH
            </p>
            <h1 className="font-display mt-1 text-2xl font-semibold text-[#F5F5F0]">
              Aaramish Staff Portal
            </h1>
            <p className="mt-1.5 text-xs text-[#A6A298]">Enter 4-Digit PIN</p>
          </div>

          {/* Masked PIN indicator dots */}
          <div
            role="status"
            aria-label={`${pin.length} of 4 digits entered`}
            className="my-7 flex items-center justify-center gap-4"
          >
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              return (
                <span
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-full border transition-all duration-150 ${
                    isLocked
                      ? 'border-[#E06C65]/50 bg-[#E06C65]/20'
                      : filled
                        ? 'scale-110 border-[#C9A24B] bg-[#C9A24B]'
                        : 'border-[#F5F5F0]/25 bg-transparent'
                  }`}
                />
              );
            })}
          </div>

          {/* Error / Lockout banner */}
          <div className="mb-5 min-h-[20px] text-center">
            {displayError && (
              <p
                role="alert"
                className="font-mono-tabular text-xs font-medium text-[#E06C65]"
              >
                {displayError}
              </p>
            )}
          </div>

          {/* Clickable numeric keypad */}
          <div className="grid grid-cols-3 gap-2.5" aria-label="Numeric keypad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={isLocked}
                onClick={() => appendDigit(digit)}
                className="font-mono-tabular flex h-14 items-center justify-center rounded-lg border border-[#F5F5F0]/10 bg-[#1B1B1B] text-xl font-medium text-[#F5F5F0] transition-colors hover:border-[#C9A24B]/55 hover:bg-[#222019] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-35"
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              disabled={isLocked}
              onClick={handleClear}
              className="flex h-14 items-center justify-center rounded-lg border border-[#F5F5F0]/8 bg-[#121212] text-xs font-medium text-[#A6A298] transition-colors hover:border-[#F5F5F0]/25 hover:text-[#F5F5F0] disabled:cursor-not-allowed disabled:opacity-35"
            >
              Clear
            </button>

            <button
              type="button"
              disabled={isLocked}
              onClick={() => appendDigit('0')}
              className="font-mono-tabular flex h-14 items-center justify-center rounded-lg border border-[#F5F5F0]/10 bg-[#1B1B1B] text-xl font-medium text-[#F5F5F0] transition-colors hover:border-[#C9A24B]/55 hover:bg-[#222019] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-35"
            >
              0
            </button>

            <button
              type="button"
              disabled={isLocked}
              onClick={handleBackspace}
              aria-label="Backspace"
              className="flex h-14 items-center justify-center rounded-lg border border-[#F5F5F0]/8 bg-[#121212] text-[#A6A298] transition-colors hover:border-[#F5F5F0]/25 hover:text-[#F5F5F0] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Delete className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
