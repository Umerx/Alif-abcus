import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  PenTool,
  Play,
  RectangleHorizontal,
  Volume2,
} from 'lucide-react';
import {
  DisplayLanguageMode,
  KidTemplateId,
  LearningItem,
  ModuleType,
  WordThemeCategory,
} from '../types/curriculum';
import { audioService } from '../services/audioService';
import { MontessoriIllustration } from './MontessoriIllustration';

interface Props {
  languageMode: DisplayLanguageMode;
  kidTemplate: KidTemplateId;
  items: LearningItem[];
  onOpenTraceForItem: (item: LearningItem) => void;
}

const WORD_THEMES: Array<{ id: 'all' | WordThemeCategory; label: string; urduLabel: string }> = [
  { id: 'all', label: 'All', urduLabel: 'سب' },
  { id: 'animals', label: 'Animals', urduLabel: 'جانور' },
  { id: 'fruits', label: 'Fruits', urduLabel: 'پھل' },
  { id: 'nature', label: 'Nature', urduLabel: 'فطرت' },
  { id: 'home', label: 'Home', urduLabel: 'گھر' },
];

function getWordBreakdown(item: LearningItem): string[] {
  if (item.letterBreakdown && item.letterBreakdown.length > 0) {
    return item.letterBreakdown;
  }
  return Array.from(item.symbol.replace(/\s+/g, ''));
}

const cardSlideVariants = {
  enter: (direction: 1 | -1) => ({
    x: direction * 22,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: 1 | -1) => ({
    x: direction * -22,
    opacity: 0,
  }),
};

export const AlphabetWordStudio: React.FC<Props> = ({
  languageMode,
  kidTemplate,
  items,
  onOpenTraceForItem,
}) => {
  const [subModule, setSubModule] = useState<'alphabet' | 'word'>('alphabet');
  const [alphaViewMode, setAlphaViewMode] = useState<'grid' | 'card'>(
    kidTemplate === 'tiles' ? 'grid' : 'card'
  );
  const [wordTheme, setWordTheme] = useState<'all' | WordThemeCategory>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [scenePlayNonce, setScenePlayNonce] = useState(0);

  // Interactive letter-by-letter breakdown highlight state
  const [activeLetterIdx, setActiveLetterIdx] = useState<number | null>(null);
  const [isSoundingOut, setIsSoundingOut] = useState(false);
  const soundOutTimersRef = useRef<number[]>([]);
  const swipeStartX = useRef<number | null>(null);

  // Adapt view mode cleanly when switching Kid Templates
  useEffect(() => {
    if (kidTemplate === 'toddler') {
      setAlphaViewMode('card');
      setWordTheme('all');
    } else if (kidTemplate === 'storybook') {
      setAlphaViewMode('card');
    } else {
      setAlphaViewMode('grid');
    }
  }, [kidTemplate]);

  const clearSoundOutTimers = () => {
    soundOutTimersRef.current.forEach((t) => window.clearTimeout(t));
    soundOutTimersRef.current = [];
    setIsSoundingOut(false);
    setActiveLetterIdx(null);
  };

  useEffect(() => {
    return () => {
      soundOutTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const filteredItems = useMemo(() => {
    let active = items.filter((i) => i.isActive && i.moduleType === subModule);
    if (languageMode === 'en') {
      active = active.filter((i) => i.language === 'en');
    } else if (languageMode === 'ur') {
      active = active.filter((i) => i.language === 'ur');
    }
    if (subModule === 'word' && wordTheme !== 'all' && kidTemplate !== 'toddler') {
      active = active.filter((i) => i.themeCategory === wordTheme);
    }
    return active;
  }, [items, languageMode, subModule, wordTheme, kidTemplate]);

  useEffect(() => {
    setSelectedIndex(0);
    clearSoundOutTimers();
  }, [languageMode, subModule, wordTheme]);

  const currentItem =
    filteredItems[Math.min(selectedIndex, Math.max(0, filteredItems.length - 1))];

  const handleSelect = (idx: number, openCard = false, dirOverride?: 1 | -1) => {
    if (filteredItems.length === 0) return;
    clearSoundOutTimers();
    const bounded = (idx + filteredItems.length) % filteredItems.length;
    const next = filteredItems[bounded];
    if (dirOverride) {
      setSlideDirection(dirOverride);
    } else {
      const isRtlNext = next?.language === 'ur';
      const indexDelta = bounded - selectedIndex;
      const logicalDir = indexDelta >= 0 ? 1 : -1;
      setSlideDirection(isRtlNext ? (-logicalDir as 1 | -1) : logicalDir);
    }
    setSelectedIndex(bounded);
    audioService.playWoodTap(bounded % 7);
    if (next) {
      audioService.playLearningItem(next);
    }
    if (openCard) {
      setAlphaViewMode('card');
    }
  };

  const handleSelectById = (id: string, openCard = false) => {
    const idx = filteredItems.findIndex((i) => i.id === id);
    if (idx !== -1) {
      handleSelect(idx, openCard);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    swipeStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (swipeStartX.current === null) return;
    const delta = e.clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (Math.abs(delta) > 55) {
      const isRtl = currentItem?.language === 'ur';
      if (delta < 0) {
        handleSelect(isRtl ? selectedIndex - 1 : selectedIndex + 1, false, 1);
      } else {
        handleSelect(isRtl ? selectedIndex + 1 : selectedIndex - 1, false, -1);
      }
    }
  };

  const handleSubModuleSwitch = (nextMod: Extract<ModuleType, 'alphabet' | 'word'>) => {
    clearSoundOutTimers();
    setSubModule(nextMod);
    audioService.playWoodTap(2);
  };

  const handleTapBreakdownLetter = (letter: string, idx: number, lang: 'en' | 'ur') => {
    clearSoundOutTimers();
    setActiveLetterIdx(idx);
    audioService.playWoodTap(idx % 7);
    audioService.speakText(letter, lang);
    const timer = window.setTimeout(() => {
      setActiveLetterIdx(null);
    }, 650);
    soundOutTimersRef.current = [timer];
  };

  const handleSoundOutWord = (item: LearningItem) => {
    clearSoundOutTimers();
    const letters = getWordBreakdown(item);
    if (letters.length === 0) {
      audioService.playLearningItem(item);
      return;
    }

    setIsSoundingOut(true);
    const timers: number[] = [];

    letters.forEach((letter, idx) => {
      const t = window.setTimeout(() => {
        setActiveLetterIdx(idx);
        audioService.playWoodTap(idx % 7);
        audioService.speakText(letter, item.language);
      }, idx * 620);
      timers.push(t);
    });

    const finishTimer = window.setTimeout(() => {
      setActiveLetterIdx(null);
      setIsSoundingOut(false);
      audioService.playStrokeSuccess(2);
      setScenePlayNonce((n) => n + 1);
      audioService.playLearningItem(item);
    }, letters.length * 620 + 260);
    timers.push(finishTimer);

    soundOutTimersRef.current = timers;
  };

  const urduGridItems = useMemo(
    () => filteredItems.filter((i) => i.language === 'ur'),
    [filteredItems]
  );
  const englishGridItems = useMemo(
    () => filteredItems.filter((i) => i.language === 'en'),
    [filteredItems]
  );

  const isUrduPrimary = languageMode === 'ur';

  if (!currentItem) {
    return (
      <div className="space-y-5">
        <div className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
          <button
            type="button"
            onClick={() => handleSubModuleSwitch('alphabet')}
            className={`min-h-[46px] px-5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              subModule === 'alphabet'
                ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-sm border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isUrduPrimary ? 'حروف' : 'Letters'}
          </button>
          <button
            type="button"
            onClick={() => handleSubModuleSwitch('word')}
            className={`min-h-[46px] px-5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              subModule === 'word'
                ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-sm border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isUrduPrimary ? 'الفاظ' : 'Words'}
          </button>
        </div>

        <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-2xl p-10 text-center space-y-2">
          <p className="font-display text-xl font-semibold text-[var(--text-primary)]">
            {isUrduPrimary ? 'کوئی کارڈ دستیاب نہیں' : 'No cards in this section'}
          </p>
        </div>
      </div>
    );
  }

  const isUrduItem = currentItem.language === 'ur';
  const breakdownLetters = subModule === 'word' ? getWordBreakdown(currentItem) : [];

  // =========================================================================
  // TEMPLATE 3: TODDLER FOCUS (Ultra-minimal single giant focus stage)
  // =========================================================================
  if (kidTemplate === 'toddler') {
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Oversized Simple Letters / Words Switch */}
        <div className="flex justify-center">
          <div className="inline-flex items-center p-1.5 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-2xl">
            <button
              type="button"
              onClick={() => handleSubModuleSwitch('alphabet')}
              className={`min-h-[50px] px-7 rounded-xl text-base font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                subModule === 'alphabet'
                  ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-sm border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isUrduPrimary ? 'حروف' : 'Letters'}
            </button>
            <button
              type="button"
              onClick={() => handleSubModuleSwitch('word')}
              className={`min-h-[50px] px-7 rounded-xl text-base font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                subModule === 'word'
                  ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-sm border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isUrduPrimary ? 'الفاظ' : 'Words'}
            </button>
          </div>
        </div>

        {/* Giant Calm Focus Card */}
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          dir={isUrduItem ? 'rtl' : 'ltr'}
          className="paper-sheet rounded-3xl p-6 sm:p-10 select-none touch-pan-y overflow-hidden"
        >
          <AnimatePresence mode="wait" custom={slideDirection}>
            <motion.div
              key={currentItem.id}
              custom={slideDirection}
              variants={cardSlideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center text-center space-y-6"
            >
              <div className="flex flex-col sm:flex-row items-center justify-center gap-6 w-full">
                {/* Giant Tappable Letter / Word Block */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    audioService.playLearningItem(currentItem);
                    setScenePlayNonce((n) => n + 1);
                  }}
                  aria-label={`Hear ${currentItem.label}`}
                  className="wood-block w-52 h-52 sm:w-60 sm:h-60 rounded-3xl flex flex-col items-center justify-center p-5 cursor-pointer"
                >
                  <span
                    className={
                      isUrduItem
                        ? subModule === 'word'
                          ? 'font-urdu text-[4.8rem] text-[var(--text-primary)] select-none'
                          : 'font-urdu text-[7.5rem] text-[var(--text-primary)] select-none'
                        : subModule === 'word'
                        ? 'font-display text-5xl font-bold leading-none text-[var(--text-primary)] select-none'
                        : 'font-display text-[7.5rem] font-bold leading-none text-[var(--text-primary)] select-none'
                    }
                    style={
                      currentItem.fontFamilyOverride
                        ? { fontFamily: currentItem.fontFamilyOverride }
                        : undefined
                    }
                  >
                    {currentItem.symbol}
                  </span>
                </motion.button>

                {/* Giant Tappable Picture */}
                <div className="w-48 h-48 sm:w-56 sm:h-56 rounded-3xl bg-[var(--surface-wood)]/70 border border-[var(--border-subtle)] flex items-center justify-center p-4">
                  <MontessoriIllustration
                    visualKey={currentItem.visualKey}
                    customImageDataUrl={currentItem.customImageDataUrl}
                    label={currentItem.label}
                    className="w-full h-full"
                    interactive
                    triggerNonce={scenePlayNonce}
                    onInteract={() => {
                      audioService.playVisualEffectCue(currentItem.visualKey);
                      audioService.playLearningItem(currentItem);
                    }}
                  />
                </div>
              </div>

              <h2
                className={
                  isUrduItem
                    ? 'font-urdu text-5xl sm:text-6xl font-bold text-[var(--text-primary)]'
                    : 'font-display text-4xl sm:text-5xl font-bold text-[var(--text-primary)]'
                }
              >
                {currentItem.label}
              </h2>
            </motion.div>
          </AnimatePresence>

          {/* Oversized 4-Button Toddler Deck */}
          <div
            dir={isUrduItem ? 'rtl' : 'ltr'}
            className="mt-8 pt-6 border-t border-[var(--border-subtle)] grid grid-cols-2 sm:grid-cols-4 gap-3"
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => handleSelect(selectedIndex - 1, false, isUrduItem ? 1 : -1)}
              className="wood-block min-h-[60px] px-4 rounded-2xl text-[var(--text-primary)] font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {isUrduItem ? <ChevronRight className="w-6 h-6" /> : <ChevronLeft className="w-6 h-6" />}
              <span>{isUrduItem ? 'پچھلا' : 'Back'}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                audioService.playLearningItem(currentItem);
                setScenePlayNonce((n) => n + 1);
              }}
              className="wood-block wood-block-primary min-h-[60px] px-4 rounded-2xl text-white font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-6 h-6" />
              <span>{isUrduItem ? 'سنیں' : 'Hear'}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => onOpenTraceForItem(currentItem)}
              className="wood-block min-h-[60px] px-4 rounded-2xl text-[var(--accent-guide)] font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <PenTool className="w-5 h-5" />
              <span>{isUrduItem ? 'لکھیں' : 'Trace'}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => handleSelect(selectedIndex + 1, false, isUrduItem ? -1 : 1)}
              className="wood-block min-h-[60px] px-4 rounded-2xl text-[var(--text-primary)] font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isUrduItem ? 'اگلا' : 'Next'}</span>
              {isUrduItem ? <ChevronLeft className="w-6 h-6" /> : <ChevronRight className="w-6 h-6" />}
            </motion.button>
          </div>
        </div>
      </div>
    );
  }

  // Picture-first Qaida Grid section (used in Tiles template)
  const renderQaidaGridSection = (sectionItems: LearningItem[], lang: 'en' | 'ur', heading: string) => {
    if (sectionItems.length === 0) return null;
    const isRtl = lang === 'ur';
    return (
      <div className="space-y-3">
        <h3
          className={
            isRtl
              ? 'font-urdu-tight text-2xl font-bold text-[var(--text-primary)]'
              : 'font-display text-xl font-bold text-[var(--text-primary)]'
          }
        >
          {heading}
        </h3>

        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-7 gap-3"
        >
          {sectionItems.map((item) => {
            const isSelected = item.id === currentItem.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => handleSelectById(item.id, false)}
                onDoubleClick={() => handleSelectById(item.id, true)}
                className={`wood-block rounded-2xl px-2 py-3 flex flex-col items-center justify-between gap-1 text-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-guide)] ${
                  isRtl ? 'min-h-[124px]' : 'min-h-[116px]'
                } ${
                  isSelected
                    ? 'border-[var(--accent-primary)] bg-[var(--surface-paper)] ring-2 ring-[var(--accent-primary)]/40'
                    : 'hover:border-[var(--accent-primary)]'
                }`}
              >
                <div className="w-9 h-9 flex items-center justify-center shrink-0">
                  <MontessoriIllustration
                    visualKey={item.visualKey}
                    customImageDataUrl={item.customImageDataUrl}
                    label={item.label}
                    className="w-9 h-9"
                  />
                </div>

                <span
                  className={
                    isRtl
                      ? 'font-urdu text-4xl text-[var(--text-primary)] leading-[1.7] select-none'
                      : 'font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] leading-none select-none'
                  }
                  style={
                    item.fontFamilyOverride
                      ? { fontFamily: item.fontFamilyOverride }
                      : undefined
                  }
                >
                  {item.symbol}
                </span>

                <span
                  className={
                    isRtl
                      ? 'font-urdu-tight text-sm text-[var(--text-secondary)] truncate w-full'
                      : 'text-xs font-semibold text-[var(--text-secondary)] truncate w-full'
                  }
                >
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    );
  };

  const isStorybook = kidTemplate === 'storybook';

  return (
    <div className="space-y-6">
      {/* Simplified Sub-module & View Mode Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
            <button
              type="button"
              onClick={() => handleSubModuleSwitch('alphabet')}
              className={`min-h-[46px] px-5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                subModule === 'alphabet'
                  ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-sm border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isUrduPrimary ? 'حروف' : 'Letters'}
            </button>
            <button
              type="button"
              onClick={() => handleSubModuleSwitch('word')}
              className={`min-h-[46px] px-5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                subModule === 'word'
                  ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-sm border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isUrduPrimary ? 'الفاظ' : 'Words'}
            </button>
          </div>

          {/* Grid / Big Card Switcher (shown in Tiles template for Letters) */}
          {subModule === 'alphabet' && !isStorybook && (
            <div className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
              <button
                type="button"
                onClick={() => setAlphaViewMode('grid')}
                className={`min-h-[46px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  alphaViewMode === 'grid'
                    ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
                <span>{isUrduPrimary ? 'بلاکس' : 'Tiles'}</span>
              </button>
              <button
                type="button"
                onClick={() => setAlphaViewMode('card')}
                className={`min-h-[46px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  alphaViewMode === 'card'
                    ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <RectangleHorizontal className="w-4 h-4" />
                <span>{isUrduPrimary ? 'بڑا کارڈ' : 'Big Card'}</span>
              </button>
            </div>
          )}
        </div>

        {(alphaViewMode === 'card' || subModule === 'word') && (
          <span className="text-sm font-semibold text-[var(--text-secondary)] tabular-nums">
            {selectedIndex + 1} / {filteredItems.length}
          </span>
        )}
      </div>

      {/* Theme Filter Bar in Words Mode */}
      {subModule === 'word' && (
        <div
          role="group"
          aria-label="Word theme filter"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        >
          {WORD_THEMES.map((theme) => {
            const active = wordTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  setWordTheme(theme.id);
                  audioService.playWoodTap(1);
                }}
                className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                  active
                    ? 'bg-[var(--text-primary)] text-[var(--surface-paper)] border-[var(--text-primary)]'
                    : 'bg-[var(--surface-paper)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {languageMode === 'ur' ? (
                  <span className="font-urdu-tight text-base">{theme.urduLabel}</span>
                ) : (
                  theme.label
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* VIEW A: PICTURE-FIRST BIG TILES GRID (Tiles Template, Letters) */}
      <AnimatePresence mode="wait">
        {subModule === 'alphabet' && alphaViewMode === 'grid' && !isStorybook ? (
          <motion.div
            key="qaida-grid"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            {/* Active Selected Letter Spotlight Strip */}
            <div
              dir={isUrduItem ? 'rtl' : 'ltr'}
              className="paper-sheet rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-16 h-16 rounded-2xl bg-[var(--surface-wood)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                  <span
                    className={
                      isUrduItem
                        ? 'font-urdu text-4xl text-[var(--text-primary)]'
                        : 'font-display text-4xl font-bold text-[var(--text-primary)]'
                    }
                  >
                    {currentItem.symbol}
                  </span>
                </div>

                <div className="w-16 h-16 shrink-0 flex items-center justify-center">
                  <MontessoriIllustration
                    visualKey={currentItem.visualKey}
                    customImageDataUrl={currentItem.customImageDataUrl}
                    label={currentItem.label}
                    className="w-16 h-16"
                    interactive
                    onInteract={() => audioService.playVisualEffectCue(currentItem.visualKey)}
                  />
                </div>

                <div className="min-w-0">
                  <p
                    className={
                      isUrduItem
                        ? 'font-urdu-tight text-3xl font-bold text-[var(--text-primary)]'
                        : 'font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]'
                    }
                  >
                    {currentItem.label}
                  </p>
                  {languageMode === 'bilingual' && currentItem.bilingualGloss && (
                    <p className="text-sm text-[var(--text-secondary)] truncate">
                      {currentItem.bilingualGloss}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => audioService.playLearningItem(currentItem)}
                  className="wood-block wood-block-primary min-h-[48px] px-5 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>{isUrduItem ? 'سنیں' : 'Hear'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAlphaViewMode('card')}
                  className="wood-block min-h-[48px] px-4 rounded-xl text-[var(--text-primary)] text-sm font-semibold whitespace-nowrap cursor-pointer"
                >
                  {isUrduItem ? 'بڑا کارڈ' : 'Big Card'}
                </button>

                <button
                  type="button"
                  onClick={() => onOpenTraceForItem(currentItem)}
                  className="wood-block min-h-[48px] px-4 rounded-xl text-[var(--accent-guide)] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <PenTool className="w-4 h-4" />
                  <span>{isUrduItem ? 'لکھیں' : 'Trace'}</span>
                </button>
              </div>
            </div>

            {/* Picture-First Tile Grid(s) */}
            <div className="space-y-8">
              {languageMode === 'ur' &&
                renderQaidaGridSection(urduGridItems, 'ur', 'اردو حروفِ تہجی')}
              {languageMode === 'en' &&
                renderQaidaGridSection(englishGridItems, 'en', 'A – Z')}
              {languageMode === 'bilingual' && (
                <>
                  {renderQaidaGridSection(urduGridItems, 'ur', 'اردو حروفِ تہجی')}
                  {renderQaidaGridSection(englishGridItems, 'en', 'A – Z')}
                </>
              )}
            </div>
          </motion.div>
        ) : (
          /* VIEW B: BIG CARD / STORYBOOK OPEN-BOOK STAGE */
          <motion.div
            key="card-focus"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            <div
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              dir={isUrduItem ? 'rtl' : 'ltr'}
              className="paper-sheet rounded-3xl p-6 sm:p-10 select-none touch-pan-y overflow-hidden"
            >
              <AnimatePresence mode="wait" custom={slideDirection}>
                <motion.div
                  key={currentItem.id}
                  custom={slideDirection}
                  variants={cardSlideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className={`grid grid-cols-1 md:grid-cols-12 gap-8 items-center ${
                    isStorybook ? 'md:divide-x md:divide-[var(--border-subtle)]' : ''
                  }`}
                >
                  {/* Storybook Left Page: Framed Big Animated Illustration | Tiles Left: Symbol Block */}
                  {isStorybook ? (
                    <div className="md:col-span-6 flex flex-col items-center justify-center md:pe-6">
                      <div className="w-52 h-52 sm:w-64 sm:h-64 rounded-3xl bg-[var(--surface-wood)]/70 border border-[var(--border-subtle)] flex items-center justify-center p-5">
                        <MontessoriIllustration
                          visualKey={currentItem.visualKey}
                          customImageDataUrl={currentItem.customImageDataUrl}
                          label={currentItem.label}
                          className="w-full h-full"
                          interactive
                          showActionHint
                          triggerNonce={scenePlayNonce}
                          onInteract={() => {
                            audioService.playVisualEffectCue(currentItem.visualKey);
                            audioService.playLearningItem(currentItem);
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="md:col-span-5 flex flex-col items-center justify-center">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => {
                          audioService.playLearningItem(currentItem);
                          setScenePlayNonce((n) => n + 1);
                        }}
                        aria-label={`Hear ${currentItem.label}`}
                        className="wood-block w-full max-w-[300px] aspect-square rounded-3xl flex flex-col items-center justify-center p-6 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-guide)]"
                      >
                        <span
                          className={
                            isUrduItem
                              ? subModule === 'word'
                                ? 'font-urdu text-[5.2rem] sm:text-[6.2rem] text-[var(--text-primary)] select-none'
                                : 'font-urdu text-[7.5rem] sm:text-[8.5rem] text-[var(--text-primary)] select-none'
                              : subModule === 'word'
                              ? 'font-display text-5xl sm:text-6xl font-bold leading-none text-[var(--text-primary)] tracking-wide select-none'
                              : 'font-display text-[7.5rem] sm:text-[8.5rem] font-bold leading-none text-[var(--text-primary)] select-none'
                          }
                          style={
                            currentItem.fontFamilyOverride
                              ? { fontFamily: currentItem.fontFamilyOverride }
                              : undefined
                          }
                        >
                          {currentItem.symbol}
                        </span>

                        {!isUrduItem && subModule === 'alphabet' && currentItem.secondarySymbol && (
                          <span className="font-display text-4xl font-semibold text-[var(--text-secondary)] mt-1">
                            {currentItem.secondarySymbol}
                          </span>
                        )}
                      </motion.button>
                    </div>
                  )}

                  {/* Second Column / Storybook Right Page */}
                  <div
                    className={`${
                      isStorybook ? 'md:col-span-6 md:ps-8' : 'md:col-span-7'
                    } flex flex-col items-center md:items-start text-center md:text-start space-y-5`}
                  >
                    {isStorybook ? (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => {
                          audioService.playLearningItem(currentItem);
                          setScenePlayNonce((n) => n + 1);
                        }}
                        className="wood-block px-7 py-4 rounded-3xl inline-flex items-baseline gap-3 cursor-pointer"
                      >
                        <span
                          className={
                            isUrduItem
                              ? subModule === 'word'
                                ? 'font-urdu text-6xl text-[var(--text-primary)]'
                                : 'font-urdu text-7xl text-[var(--text-primary)]'
                              : subModule === 'word'
                              ? 'font-display text-5xl font-bold text-[var(--text-primary)]'
                              : 'font-display text-7xl font-bold text-[var(--text-primary)]'
                          }
                          style={
                            currentItem.fontFamilyOverride
                              ? { fontFamily: currentItem.fontFamilyOverride }
                              : undefined
                          }
                        >
                          {currentItem.symbol}
                        </span>
                        {!isUrduItem && subModule === 'alphabet' && currentItem.secondarySymbol && (
                          <span className="font-display text-4xl font-semibold text-[var(--text-secondary)]">
                            {currentItem.secondarySymbol}
                          </span>
                        )}
                      </motion.button>
                    ) : (
                      <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-2xl bg-[var(--surface-wood)]/70 border border-[var(--border-subtle)] flex items-center justify-center p-3">
                        <MontessoriIllustration
                          visualKey={currentItem.visualKey}
                          customImageDataUrl={currentItem.customImageDataUrl}
                          label={currentItem.label}
                          className="w-full h-full"
                          interactive
                          showActionHint
                          triggerNonce={scenePlayNonce}
                          onInteract={() => audioService.playVisualEffectCue(currentItem.visualKey)}
                        />
                      </div>
                    )}

                    <div className="space-y-1">
                      <h2
                        className={
                          isUrduItem
                            ? 'font-urdu text-5xl sm:text-6xl font-bold text-[var(--text-primary)]'
                            : 'font-display text-4xl sm:text-5xl font-bold text-[var(--text-primary)]'
                        }
                      >
                        {currentItem.label}
                      </h2>

                      {languageMode === 'bilingual' && currentItem.bilingualGloss && (
                        <p
                          className={
                            !isUrduItem
                              ? 'font-urdu-tight text-2xl text-[var(--text-secondary)]'
                              : 'text-lg font-medium text-[var(--text-secondary)]'
                          }
                        >
                          {currentItem.bilingualGloss}
                        </p>
                      )}
                    </div>

                    {/* Interactive Letter-by-Letter Breakdown Tray (Word Cards) */}
                    {subModule === 'word' && breakdownLetters.length > 0 && (
                      <div className="w-full bg-[var(--surface-wood)]/70 border border-[var(--border-subtle)] rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-[var(--text-secondary)]">
                            {isUrduItem ? 'حروف توڑ کر سنیں' : 'Tap each letter'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSoundOutWord(currentItem)}
                            disabled={isSoundingOut}
                            className="min-h-[38px] px-3.5 rounded-xl bg-[var(--surface-paper)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--accent-primary)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>
                              {isSoundingOut
                                ? '...'
                                : isUrduItem
                                ? 'جوڑ توڑ سنیں'
                                : 'Sound It Out'}
                            </span>
                          </button>
                        </div>

                        <div
                          dir={isUrduItem ? 'rtl' : 'ltr'}
                          className="flex flex-wrap items-center justify-center md:justify-start gap-2"
                        >
                          {breakdownLetters.map((letter, idx) => {
                            const isHighlighted = activeLetterIdx === idx;
                            return (
                              <React.Fragment key={`${currentItem.id}-lb-${idx}`}>
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.92 }}
                                  animate={
                                    isHighlighted
                                      ? { y: -6, scale: 1.08 }
                                      : { y: 0, scale: 1 }
                                  }
                                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                                  onClick={() =>
                                    handleTapBreakdownLetter(letter, idx, currentItem.language)
                                  }
                                  className={`wood-block min-w-[56px] min-h-[60px] px-3 rounded-xl font-bold flex items-center justify-center cursor-pointer transition-colors ${
                                    isHighlighted
                                      ? 'wood-block-primary text-white'
                                      : 'text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                                  } ${
                                    isUrduItem
                                      ? 'font-urdu text-3xl leading-[1.9]'
                                      : 'font-display text-2xl'
                                  }`}
                                >
                                  {letter}
                                </motion.button>
                                {idx < breakdownLetters.length - 1 && (
                                  <span
                                    aria-hidden="true"
                                    className="text-base font-bold text-[var(--text-secondary)]/70 px-0.5"
                                  >
                                    +
                                  </span>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Oversized Child Actions */}
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => {
                          audioService.playLearningItem(currentItem);
                          setScenePlayNonce((n) => n + 1);
                        }}
                        className="wood-block wood-block-primary min-h-[54px] px-6 py-3 rounded-2xl text-white font-semibold text-base inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-5 h-5" />
                        <span>{isUrduItem ? 'سنیں' : 'Hear'}</span>
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => onOpenTraceForItem(currentItem)}
                        className="wood-block min-h-[54px] px-6 py-3 rounded-2xl text-[var(--text-primary)] font-semibold text-base inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <PenTool className="w-5 h-5 text-[var(--accent-guide)]" />
                        <span>{isUrduItem ? 'لکھیں' : 'Trace'}</span>
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Bottom Prev / Next Large Wooden Controls (RTL-mirrored in Urdu) */}
              <div
                dir={isUrduItem ? 'rtl' : 'ltr'}
                className="mt-8 pt-6 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4"
              >
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleSelect(selectedIndex - 1, false, isUrduItem ? 1 : -1)}
                  className="wood-block min-h-[54px] px-6 py-2.5 rounded-2xl text-[var(--text-primary)] font-semibold text-base inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isUrduItem ? (
                    <ChevronRight className="w-5 h-5" />
                  ) : (
                    <ChevronLeft className="w-5 h-5" />
                  )}
                  <span>{isUrduItem ? 'پچھلا' : 'Back'}</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleSelect(selectedIndex + 1, false, isUrduItem ? -1 : 1)}
                  className="wood-block min-h-[54px] px-6 py-2.5 rounded-2xl text-[var(--text-primary)] font-semibold text-base inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isUrduItem ? 'اگلا' : 'Next'}</span>
                  {isUrduItem ? (
                    <ChevronLeft className="w-5 h-5" />
                  ) : (
                    <ChevronRight className="w-5 h-5" />
                  )}
                </motion.button>
              </div>
            </div>

            {/* Horizontal Wooden Tile Rail */}
            <div
              dir={languageMode === 'ur' ? 'rtl' : 'ltr'}
              className="wood-tray rounded-2xl p-3 overflow-x-auto no-scrollbar"
            >
              <div className="flex items-center gap-2.5 min-w-max">
                {filteredItems.map((item, idx) => {
                  const active = idx === selectedIndex;
                  const urdu = item.language === 'ur';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(idx)}
                      className={`min-w-[58px] min-h-[58px] px-3.5 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[var(--accent-primary-btn)] text-white shadow-[0_2px_0_var(--accent-primary-shadow)]'
                          : 'bg-[var(--surface-paper)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)]'
                      } ${urdu ? 'font-urdu-tight text-2xl' : 'font-display text-lg'}`}
                    >
                      {item.symbol}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
