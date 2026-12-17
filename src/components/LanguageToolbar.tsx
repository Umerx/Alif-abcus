import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  LayoutGrid,
  Lock,
  SlidersHorizontal,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DisplayLanguageMode,
  KidTemplateId,
  ThemeId,
} from '../types/curriculum';
import { THEME_OPTIONS } from '../services/canvasThemeSync';
import { KID_TEMPLATE_OPTIONS } from './TemplateLauncherModal';

interface Props {
  kidTemplate: KidTemplateId;
  onChangeTemplate: (template: KidTemplateId) => void;
  languageMode: DisplayLanguageMode;
  onChangeLanguage: (mode: DisplayLanguageMode) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  themeId: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  controlsLocked: boolean;
  onLockControls: () => void;
  onRequestUnlockControls: () => void;
  onOpenLauncher: () => void;
}

const LANGUAGE_MODES: Array<{ value: DisplayLanguageMode; label: string; short: string; urdu?: boolean }> = [
  { value: 'en', label: 'English', short: 'EN' },
  { value: 'ur', label: 'اردو', short: 'اردو', urdu: true },
  { value: 'bilingual', label: 'Bilingual', short: 'EN + اردو' },
];

export const LanguageToolbar: React.FC<Props> = ({
  kidTemplate,
  onChangeTemplate,
  languageMode,
  onChangeLanguage,
  soundEnabled,
  onToggleSound,
  themeId,
  onChangeTheme,
  controlsLocked,
  onLockControls,
  onRequestUnlockControls,
  onOpenLauncher,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const activeTemplate =
    KID_TEMPLATE_OPTIONS.find((t) => t.id === kidTemplate) ?? KID_TEMPLATE_OPTIONS[0];
  const activeTheme = THEME_OPTIONS.find((t) => t.id === themeId) ?? THEME_OPTIONS[0];
  const activeLang =
    LANGUAGE_MODES.find((l) => l.value === languageMode) ?? LANGUAGE_MODES[0];

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3.5 border-b border-[var(--border-subtle)]">
      {/* Quiet unboxed summary of current child mode */}
      <div className="flex items-center gap-2 text-xs sm:text-sm text-[var(--text-secondary)] min-w-0">
        <span className="font-semibold text-[var(--text-primary)] truncate">
          {activeTemplate.shortLabel}
        </span>
        <span aria-hidden="true">·</span>
        <span className={activeLang.urdu ? 'font-urdu-tight text-sm leading-none' : ''}>
          {activeLang.label}
        </span>
        <span aria-hidden="true" className="hidden sm:inline">
          ·
        </span>
        <span className="hidden sm:inline truncate">{activeTheme.shortLabel}</span>
        {controlsLocked && (
          <>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)]">
              <Lock className="w-3.5 h-3.5" />
              <span>Locked</span>
            </span>
          </>
        )}
      </div>

      {/* Universal Switchable & Lockable Controls Dropdown + Sound */}
      <div className="flex items-center gap-2">
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={
              controlsLocked
                ? 'Mode controls are locked — click to unlock with Parent PIN'
                : 'Switch kid template, language, theme, or lock controls'
            }
            className={`min-h-[44px] px-3.5 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-guide)] ${
              controlsLocked
                ? 'bg-[var(--surface-wood)] border-[var(--accent-primary)]/50 text-[var(--text-primary)]'
                : 'bg-[var(--surface-paper)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
            }`}
          >
            {controlsLocked ? (
              <Lock className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            ) : (
              <SlidersHorizontal className="w-4 h-4 text-[var(--accent-guide)] shrink-0" />
            )}
            <span>{controlsLocked ? 'Mode Locked' : 'Switch Mode'}</span>
            <span className="inline-flex items-center -space-x-1 shrink-0" aria-hidden="true">
              <span
                className="w-3 h-3 rounded-full border border-[var(--border-strong)]"
                style={{ backgroundColor: activeTheme.swatches.paper }}
              />
              <span
                className="w-3 h-3 rounded-full border border-[var(--border-strong)]"
                style={{ backgroundColor: activeTheme.swatches.accent }}
              />
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[var(--text-secondary)] transition-transform ${
                menuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Mode, language, and theme switcher"
              className="absolute right-0 mt-2 w-[310px] sm:w-[340px] rounded-2xl bg-[var(--surface-paper)] border border-[var(--border-subtle)] shadow-2xl p-3.5 z-50 space-y-4"
            >
              {controlsLocked ? (
                <div className="space-y-3.5">
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary)]/12 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                        Child Controls Locked
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        Template ({activeTemplate.shortLabel}), language ({activeLang.label}), and theme ({activeTheme.shortLabel}) are locked to prevent accidental taps.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onRequestUnlockControls();
                    }}
                    className="w-full wood-block wood-block-primary min-h-[44px] px-4 rounded-xl text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Unlock className="w-4 h-4" />
                    <span>Unlock Controls with Parent PIN</span>
                  </button>
                </div>
              ) : (
                <>
                  {/* 1. Kid UI Template Selector */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Kid Layout Template
                    </p>
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
                      {KID_TEMPLATE_OPTIONS.map((tpl) => {
                        const selected = tpl.id === kidTemplate;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => onChangeTemplate(tpl.id)}
                            className={`min-h-[38px] px-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                              selected
                                ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {tpl.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Language Selector */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Language
                    </p>
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
                      {LANGUAGE_MODES.map((m) => {
                        const selected = m.value === languageMode;
                        return (
                          <button
                            key={m.value}
                            type="button"
                            onClick={() => onChangeLanguage(m.value)}
                            className={`min-h-[38px] px-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                              selected
                                ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            } ${m.urdu ? 'font-urdu-tight text-sm leading-none' : ''}`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Visual Theme Selector */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Theme
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {THEME_OPTIONS.map((opt) => {
                        const selected = opt.id === themeId;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onChangeTheme(opt.id)}
                            className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                              selected
                                ? 'bg-[var(--surface-wood)] border-[var(--accent-guide)] text-[var(--text-primary)]'
                                : 'bg-[var(--surface-paper)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <span className="truncate">{opt.shortLabel}</span>
                            <span className="inline-flex items-center gap-1 shrink-0">
                              <span
                                className="w-3 h-3 rounded-full border border-[var(--border-strong)]"
                                style={{ backgroundColor: opt.swatches.accent }}
                              />
                              {selected && (
                                <Check className="w-3.5 h-3.5 text-[var(--accent-success)]" />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. Launcher + One-Tap Lock Mode */}
                  <div className="pt-2.5 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenLauncher();
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-[var(--surface-wood)] hover:bg-[var(--surface-tray)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <LayoutGrid className="w-3.5 h-3.5 text-[var(--accent-guide)]" />
                      <span>All Previews</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onLockControls();
                        setMenuOpen(false);
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-[var(--accent-primary-btn)] hover:bg-[var(--accent-primary-btn-hover)] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Lock Mode</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Sound Button (respects Lock Mode) */}
        <button
          type="button"
          onClick={() => {
            if (controlsLocked) {
              onRequestUnlockControls();
            } else {
              onToggleSound();
            }
          }}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          className="min-h-[44px] px-3.5 rounded-xl bg-[var(--surface-paper)] border border-[var(--border-subtle)] text-xs sm:text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-guide)]"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="w-4 h-4 text-[var(--accent-success)]" />
              <span className="hidden sm:inline">Sound</span>
            </>
          ) : (
            <>
              <VolumeX className="w-4 h-4 text-[var(--text-secondary)]" />
              <span className="hidden sm:inline">Muted</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
