import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  LayoutGrid,
  Lock,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import {
  DisplayLanguageMode,
  KidTemplateId,
  ThemeId,
} from '../types/curriculum';
import { THEME_OPTIONS } from '../services/canvasThemeSync';

export interface KidTemplateMeta {
  id: KidTemplateId;
  label: string;
  shortLabel: string;
  ageRange: string;
  description: string;
}

export const KID_TEMPLATE_OPTIONS: KidTemplateMeta[] = [
  {
    id: 'tiles',
    label: 'Picture-First Big Tiles',
    shortLabel: 'Big Tiles',
    ageRange: 'Ages 3–5',
    description: 'Oversized illustrated tap tiles with clean icons and zero adult paragraphs.',
  },
  {
    id: 'storybook',
    label: 'Storybook Stage',
    shortLabel: 'Storybook',
    ageRange: 'Ages 4–6',
    description: 'Calm open-book pages centering one warm scene at a time with gentle arrows.',
  },
  {
    id: 'toddler',
    label: 'Toddler Focus',
    shortLabel: 'Toddler',
    ageRange: 'Ages 2.5–4',
    description: 'Ultra-minimal giant symbol, huge Hear & Next buttons, and hidden toolbars.',
  },
];

interface Props {
  isOpen: boolean;
  canDismiss: boolean;
  initialTemplate: KidTemplateId;
  initialLanguage: DisplayLanguageMode;
  initialTheme: ThemeId;
  initialLocked: boolean;
  onConfirm: (config: {
    kidTemplate: KidTemplateId;
    preferredLanguage: DisplayLanguageMode;
    themeId: ThemeId;
    controlsLocked: boolean;
  }) => void;
  onClose: () => void;
}

function TemplatePreviewSketch({ id }: { id: KidTemplateId }) {
  if (id === 'tiles') {
    return (
      <div className="h-24 rounded-xl bg-[var(--background)] border border-[var(--border-subtle)] p-2.5 grid grid-cols-3 gap-2">
        <div className="rounded-lg bg-[var(--surface-wood)] border border-[var(--border-subtle)] flex flex-col items-center justify-center gap-1">
          <span className="font-display text-sm font-bold text-[var(--accent-primary)]">ABC</span>
          <span className="w-6 h-1.5 rounded-full bg-[var(--border-strong)]" />
        </div>
        <div className="rounded-lg bg-[var(--surface-wood)] border border-[var(--border-subtle)] flex flex-col items-center justify-center gap-1">
          <span className="font-display text-sm font-bold text-[var(--accent-guide)]">a</span>
          <span className="w-6 h-1.5 rounded-full bg-[var(--border-strong)]" />
        </div>
        <div className="rounded-lg bg-[var(--surface-wood)] border border-[var(--border-subtle)] flex flex-col items-center justify-center gap-1">
          <span className="font-display text-sm font-bold text-[var(--accent-success)]">123</span>
          <span className="w-6 h-1.5 rounded-full bg-[var(--border-strong)]" />
        </div>
      </div>
    );
  }

  if (id === 'storybook') {
    return (
      <div className="h-24 rounded-xl bg-[var(--background)] border border-[var(--border-subtle)] p-2.5 flex items-center gap-2">
        <div className="w-5 h-5 rounded-full bg-[var(--surface-wood)] border border-[var(--border-subtle)] shrink-0" />
        <div className="flex-1 h-full rounded-lg bg-[var(--surface-paper)] border border-[var(--border-subtle)] grid grid-cols-2 divide-x divide-[var(--border-subtle)]">
          <div className="flex items-center justify-center">
            <div className="w-9 h-9 rounded-full bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)]/40" />
          </div>
          <div className="flex flex-col items-center justify-center gap-1.5 px-2">
            <span className="font-display text-base font-bold text-[var(--text-primary)]">Aa</span>
            <span className="w-10 h-1.5 rounded-full bg-[var(--border-strong)]" />
          </div>
        </div>
        <div className="w-5 h-5 rounded-full bg-[var(--surface-wood)] border border-[var(--border-subtle)] shrink-0" />
      </div>
    );
  }

  return (
    <div className="h-24 rounded-xl bg-[var(--background)] border border-[var(--border-subtle)] p-2.5 flex flex-col justify-between gap-2">
      <div className="flex-1 rounded-lg bg-[var(--surface-paper)] border border-[var(--border-subtle)] flex items-center justify-center">
        <span className="font-display text-2xl font-bold text-[var(--accent-primary)]">A</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5 h-5">
        <div className="rounded-md bg-[var(--surface-wood)]" />
        <div className="rounded-md bg-[var(--accent-primary)]" />
        <div className="rounded-md bg-[var(--surface-wood)]" />
      </div>
    </div>
  );
}

export const TemplateLauncherModal: React.FC<Props> = ({
  isOpen,
  canDismiss,
  initialTemplate,
  initialLanguage,
  initialTheme,
  initialLocked,
  onConfirm,
  onClose,
}) => {
  const [selectedTemplate, setSelectedTemplate] = useState<KidTemplateId>(initialTemplate);
  const [selectedLanguage, setSelectedLanguage] = useState<DisplayLanguageMode>(initialLanguage);
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(initialTheme);
  const [lockOnStart, setLockOnStart] = useState<boolean>(initialLocked);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="template-launcher-title"
      className="fixed inset-0 z-50 bg-[var(--surface-scrim)] backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-3xl w-full max-w-3xl p-5 sm:p-7 shadow-2xl space-y-6 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[var(--accent-primary)]">
              Parent Quick Setup
            </p>
            <h2
              id="template-launcher-title"
              className="font-display text-2xl font-bold text-[var(--text-primary)]"
            >
              Choose Your Child&apos;s Learning Layout
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Pick a kid-simplified template, language, and theme. You can switch or lock these anytime from the top dropdown.
            </p>
          </div>
          {canDismiss && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close template launcher"
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-wood)] cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* 1. Three Kid-Simplified Design Templates */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            1. Kid-Simplified Design Template
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {KID_TEMPLATE_OPTIONS.map((tpl) => {
              const active = selectedTemplate === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTemplate(tpl.id)}
                  className={`text-left rounded-2xl p-3.5 border-2 transition-all cursor-pointer space-y-3 ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--surface-wood)]/55 shadow-xs'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-paper)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <TemplatePreviewSketch id={tpl.id} />
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                        {tpl.id === 'tiles' ? (
                          <LayoutGrid className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        ) : tpl.id === 'storybook' ? (
                          <BookOpen className="w-3.5 h-3.5 text-[var(--accent-guide)]" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-success)]" />
                        )}
                        <span>{tpl.shortLabel}</span>
                      </span>
                      {active && (
                        <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                      {tpl.ageRange}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] leading-snug">
                      {tpl.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Language & Visual Theme Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              2. Learning Language
            </p>
            <div className="grid grid-cols-3 gap-2 p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
              {(
                [
                  { id: 'en', label: 'English' },
                  { id: 'ur', label: 'اردو', urdu: true },
                  { id: 'bilingual', label: 'Bilingual' },
                ] as const
              ).map((lang) => {
                const active = selectedLanguage === lang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => setSelectedLanguage(lang.id)}
                    className={`min-h-[44px] rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    } ${'urdu' in lang && lang.urdu ? 'font-urdu-tight text-base' : ''}`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              3. Color Theme
            </p>
            <div className="grid grid-cols-2 gap-2">
              {THEME_OPTIONS.map((theme) => {
                const active = selectedTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setSelectedTheme(theme.id)}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      active
                        ? 'border-[var(--accent-guide)] bg-[var(--surface-wood)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-paper)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="truncate">{theme.shortLabel}</span>
                    <span className="inline-flex items-center -space-x-1 shrink-0" aria-hidden="true">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-[var(--border-strong)]"
                        style={{ backgroundColor: theme.swatches.paper }}
                      />
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-[var(--border-strong)]"
                        style={{ backgroundColor: theme.swatches.accent }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer: Child Lock Toggle + Primary Launch CTA */}
        <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setLockOnStart((prev) => !prev)}
            aria-pressed={lockOnStart}
            className={`min-h-[44px] px-4 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
              lockOnStart
                ? 'bg-[var(--accent-primary)]/12 border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'bg-[var(--surface-wood)]/60 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {lockOnStart ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            <span>
              {lockOnStart
                ? 'Start with Controls Locked (PIN to unlock)'
                : 'Keep Controls Unlocked for easy switching'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onConfirm({
                kidTemplate: selectedTemplate,
                preferredLanguage: selectedLanguage,
                themeId: selectedTheme,
                controlsLocked: lockOnStart,
              })
            }
            className="wood-block wood-block-primary min-h-[50px] px-6 rounded-xl text-white font-semibold text-sm sm:text-base whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start Learning
          </button>
        </div>
      </div>
    </div>
  );
};
