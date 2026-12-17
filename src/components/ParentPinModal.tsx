import React, { useEffect, useState } from 'react';
import { Delete, Lock, X } from 'lucide-react';
import { audioService } from '../services/audioService';

interface Props {
  isOpen: boolean;
  expectedPin: string;
  onUnlock: () => void;
  onClose: () => void;
  title?: string;
  subtitle?: string;
}

export const ParentPinModal: React.FC<Props> = ({
  isOpen,
  expectedPin,
  onUnlock,
  onClose,
  title = 'Parent & Admin Gate',
  subtitle = 'Enter your 4-digit PIN to manage lessons and trace paths.',
}) => {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setEntered('');
      setError(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        setEntered((prev) => prev.slice(0, -1));
        setError(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isOpen) return null;

  const handleDigit = (digit: string) => {
    if (entered.length >= 4) return;
    audioService.playWoodTap(Number(digit) % 7);
    const next = entered + digit;
    setEntered(next);
    setError(false);

    if (next.length === 4) {
      if (next === expectedPin) {
        audioService.playStrokeSuccess(2);
        window.setTimeout(() => {
          onUnlock();
        }, 120);
      } else {
        audioService.playGentleNudge();
        setError(true);
        window.setTimeout(() => {
          setEntered('');
        }, 500);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-gate-title"
      className="fixed inset-0 z-50 bg-[var(--surface-scrim)] backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-3xl w-full max-w-sm p-6 sm:p-7 shadow-xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[var(--text-primary)]">
              <Lock className="w-5 h-5 text-[var(--accent-primary)]" />
              <h2 id="pin-gate-title" className="font-display text-xl font-bold">
                {title}
              </h2>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close PIN modal"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-wood)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* PIN Indicators */}
        <div className="flex flex-col items-center space-y-2">
          <div className="flex items-center gap-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center font-mono text-2xl font-semibold transition-colors ${
                  error
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]'
                    : idx < entered.length
                    ? 'border-[var(--accent-guide)] bg-[var(--surface-wood)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--background)]'
                }`}
              >
                {idx < entered.length ? '•' : ''}
              </div>
            ))}
          </div>
          <p className="text-xs text-[var(--text-secondary)] min-h-[18px]">
            {error ? 'Incorrect PIN — please try again.' : `Default demo PIN: ${expectedPin}`}
          </p>
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="wood-block min-h-[54px] rounded-xl font-display text-xl font-bold text-[var(--text-primary)] cursor-pointer tabular-nums"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setEntered('');
              setError(false);
            }}
            className="min-h-[54px] rounded-xl bg-[var(--surface-wood)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="wood-block min-h-[54px] rounded-xl font-display text-xl font-bold text-[var(--text-primary)] cursor-pointer tabular-nums"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => {
              setEntered((prev) => prev.slice(0, -1));
              setError(false);
            }}
            aria-label="Backspace"
            className="min-h-[54px] rounded-xl bg-[var(--surface-wood)] text-[var(--text-primary)] flex items-center justify-center hover:bg-[var(--surface-tray)] cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
