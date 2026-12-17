import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  PenTool,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { DisplayLanguageMode, KidTemplateId, LearningItem } from '../types/curriculum';
import { audioService } from '../services/audioService';
import { MontessoriIllustration } from './MontessoriIllustration';

interface Props {
  languageMode: DisplayLanguageMode;
  kidTemplate: KidTemplateId;
  items: LearningItem[];
  onOpenTraceForItem: (item: LearningItem) => void;
}

const URDU_NUMBER_WORDS = ['', 'ایک', 'دو', 'تین', 'چار', 'پانچ', 'چھ', 'سات', 'آٹھ', 'نو', 'دس'];
const EN_NUMBER_WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const URDU_NUMERALS = ['', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹', '۱۰', '۱۱', '۱۲'];

export const CountingStudio: React.FC<Props> = ({
  languageMode,
  kidTemplate,
  items,
  onOpenTraceForItem,
}) => {
  const [playMode, setPlayMode] = useState<'count' | 'quiz'>('count');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [tappedIndices, setTappedIndices] = useState<number[]>([]);
  const [objectPlayNonces, setObjectPlayNonces] = useState<Record<number, number>>({});
  const [floatingCounts, setFloatingCounts] = useState<
    Array<{ id: number; idx: number; label: string }>
  >([]);
  const [quizSelection, setQuizSelection] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<'idle' | 'correct' | 'try-again'>('idle');
  const [quizShakeNonce, setQuizShakeNonce] = useState(0);

  // Keep Toddler Focus strictly in gentle Tap-to-Count mode
  useEffect(() => {
    if (kidTemplate === 'toddler') {
      setPlayMode('count');
    }
  }, [kidTemplate]);

  const countingItems = useMemo(() => {
    const targetLang = languageMode === 'ur' ? 'ur' : 'en';
    return items
      .filter((i) => i.isActive && i.moduleType === 'counting' && i.language === targetLang)
      .sort((a, b) => (a.numericValue ?? a.sortOrder) - (b.numericValue ?? b.sortOrder));
  }, [items, languageMode]);

  const currentItem = countingItems[Math.min(selectedIndex, Math.max(0, countingItems.length - 1))];
  const targetCount = Math.max(1, Math.min(12, currentItem?.numericValue ?? selectedIndex + 1));

  useEffect(() => {
    setTappedIndices([]);
    setObjectPlayNonces({});
    setFloatingCounts([]);
    setQuizSelection(null);
    setQuizFeedback('idle');
    setQuizShakeNonce(0);
  }, [selectedIndex, languageMode, playMode]);

  const quizChoices = useMemo(() => {
    const allNums = countingItems.map((i) => i.numericValue ?? i.sortOrder);
    const others = allNums.filter((n) => n !== targetCount);
    const pickA = others[(targetCount * 3) % Math.max(1, others.length)] ?? (targetCount === 1 ? 2 : 1);
    const remaining = others.filter((n) => n !== pickA);
    const pickB =
      remaining[(targetCount * 5 + 1) % Math.max(1, remaining.length)] ??
      (targetCount === 10 ? 8 : targetCount + 1);
    return [targetCount, pickA, pickB].sort((a, b) => a - b);
  }, [countingItems, targetCount]);

  if (!currentItem) {
    return (
      <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-2xl p-10 text-center">
        <p className="font-display text-xl font-semibold text-[var(--text-primary)]">
          No active counting items found
        </p>
      </div>
    );
  }

  const isUrdu = languageMode === 'ur';
  const allCounted = tappedIndices.length >= targetCount;

  const handleTapObject = (objIdx: number) => {
    if (playMode !== 'count') return;
    setObjectPlayNonces((prev) => ({ ...prev, [objIdx]: (prev[objIdx] ?? 0) + 1 }));

    if (tappedIndices.includes(objIdx)) {
      audioService.playWoodTap(objIdx);
      return;
    }

    const nextTapped = [...tappedIndices, objIdx];
    const runningNumber = nextTapped.length;
    setTappedIndices(nextTapped);
    audioService.playWoodTap(runningNumber - 1);

    const popupId = Date.now() + objIdx + Math.random();
    const popupLabel = isUrdu
      ? URDU_NUMERALS[runningNumber] ?? String(runningNumber)
      : String(runningNumber);
    setFloatingCounts((prev) => [...prev, { id: popupId, idx: objIdx, label: popupLabel }]);
    window.setTimeout(() => {
      setFloatingCounts((prev) => prev.filter((f) => f.id !== popupId));
    }, 720);

    const spokenWord = isUrdu
      ? URDU_NUMBER_WORDS[runningNumber] ?? String(runningNumber)
      : EN_NUMBER_WORDS[runningNumber] ?? String(runningNumber);
    audioService.speakText(spokenWord, isUrdu ? 'ur' : 'en');

    if (runningNumber === targetCount) {
      window.setTimeout(() => {
        audioService.playCelebration();
      }, 360);
    }
  };

  const handleQuizAnswer = (value: number) => {
    setQuizSelection(value);
    if (value === targetCount) {
      setQuizFeedback('correct');
      audioService.playCelebration();
      audioService.playLearningItem(currentItem);
    } else {
      setQuizFeedback('try-again');
      setQuizShakeNonce((n) => n + 1);
      audioService.playGentleNudge();
    }
  };

  const goOffset = (delta: number) => {
    if (countingItems.length === 0) return;
    const next = (selectedIndex + delta + countingItems.length) % countingItems.length;
    setSelectedIndex(next);
    audioService.playWoodTap(next % 7);
  };

  const formatNumeral = (n: number): string => {
    const match = countingItems.find((i) => (i.numericValue ?? i.sortOrder) === n);
    if (!match) return String(n);
    if (languageMode === 'bilingual' && match.secondarySymbol) {
      return `${match.symbol} · ${match.secondarySymbol}`;
    }
    return match.symbol;
  };

  // =========================================================================
  // TEMPLATE 3: TODDLER FOCUS (Single mega counting mat, oversized controls)
  // =========================================================================
  if (kidTemplate === 'toddler') {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="paper-sheet rounded-3xl p-6 sm:p-8 space-y-6">
          {/* Top Giant Numeral + Label */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-5 text-center sm:text-start">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => audioService.playLearningItem(currentItem)}
              className="wood-block w-36 h-36 sm:w-40 sm:h-40 rounded-3xl flex flex-col items-center justify-center cursor-pointer shrink-0"
            >
              <span
                className={
                  isUrdu
                    ? 'font-urdu-tight text-7xl font-bold text-[var(--text-primary)] tabular-nums'
                    : 'font-display text-7xl font-bold text-[var(--text-primary)] tabular-nums'
                }
              >
                {currentItem.symbol}
              </span>
              {languageMode === 'bilingual' && currentItem.secondarySymbol && (
                <span className="font-urdu-tight text-2xl text-[var(--text-secondary)]">
                  {currentItem.secondarySymbol}
                </span>
              )}
            </motion.button>

            <div className="space-y-1">
              <h2
                className={
                  isUrdu
                    ? 'font-urdu-tight text-5xl font-bold text-[var(--text-primary)]'
                    : 'font-display text-4xl sm:text-5xl font-bold text-[var(--text-primary)]'
                }
              >
                {currentItem.label}
              </h2>
              {languageMode === 'bilingual' && currentItem.bilingualGloss && (
                <p className="font-urdu-tight text-2xl text-[var(--text-secondary)]">
                  {currentItem.bilingualGloss}
                </p>
              )}
            </div>
          </div>

          {/* Spacious Tappable Objects Mat */}
          <div className="bg-[var(--surface-wood)]/60 border border-[var(--border-subtle)] rounded-3xl p-5 sm:p-6">
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-4">
              {Array.from({ length: targetCount }).map((_, idx) => {
                const tappedOrder = tappedIndices.indexOf(idx);
                const isCounted = tappedOrder !== -1;
                const itemPopups = floatingCounts.filter((f) => f.idx === idx);
                return (
                  <motion.button
                    key={`${currentItem.id}-${idx}`}
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    animate={isCounted ? { scale: [1, 1.12, 1.04] } : { scale: 1 }}
                    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                    onClick={() => handleTapObject(idx)}
                    className={`relative aspect-square rounded-2xl p-3 flex flex-col items-center justify-center transition-colors cursor-pointer ${
                      isCounted
                        ? 'bg-[var(--surface-paper)] border-2 border-[var(--accent-success)] shadow-sm'
                        : 'wood-block hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    <MontessoriIllustration
                      visualKey={currentItem.visualKey}
                      customImageDataUrl={currentItem.customImageDataUrl}
                      label={`${currentItem.label} item ${idx + 1}`}
                      className="w-16 h-16 sm:w-20 sm:h-20"
                      triggerNonce={objectPlayNonces[idx] ?? 0}
                    />
                    {isCounted && (
                      <motion.span
                        initial={{ scale: 0.4, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-[var(--accent-success-btn)] text-white text-sm font-bold flex items-center justify-center tabular-nums"
                      >
                        {tappedOrder + 1}
                      </motion.span>
                    )}
                    <AnimatePresence>
                      {itemPopups.map((popup) => (
                        <motion.span
                          key={popup.id}
                          initial={{ opacity: 0, y: 6, scale: 0.75 }}
                          animate={{ opacity: [0, 1, 0], y: -26, scale: 1.15 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.7, ease: 'easeOut' }}
                          className={`pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 font-extrabold text-[var(--accent-success)] ${
                            isUrdu ? 'font-urdu-tight text-2xl' : 'font-display text-xl'
                          }`}
                        >
                          {popup.label}
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </motion.button>
                );
              })}
            </div>

            {allCounted && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-center gap-2 text-lg font-bold text-[var(--accent-success)]"
              >
                <CheckCircle2 className="w-6 h-6" />
                <span>{isUrdu ? 'شاباش!' : `Yay! ${targetCount}!`}</span>
              </motion.div>
            )}
          </div>

          {/* Oversized Toddler Deck */}
          <div
            dir={isUrdu ? 'rtl' : 'ltr'}
            className="grid grid-cols-3 gap-3 pt-2"
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => goOffset(-1)}
              className="wood-block min-h-[60px] px-4 rounded-2xl text-[var(--text-primary)] font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {isUrdu ? <ChevronRight className="w-6 h-6" /> : <ChevronLeft className="w-6 h-6" />}
              <span>{isUrdu ? 'پچھلا' : 'Back'}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => audioService.playLearningItem(currentItem)}
              className="wood-block wood-block-primary min-h-[60px] px-4 rounded-2xl text-white font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-6 h-6" />
              <span>{isUrdu ? 'سنیں' : 'Hear'}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => goOffset(1)}
              className="wood-block min-h-[60px] px-4 rounded-2xl text-[var(--text-primary)] font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isUrdu ? 'اگلا' : 'Next'}</span>
              {isUrdu ? <ChevronLeft className="w-6 h-6" /> : <ChevronRight className="w-6 h-6" />}
            </motion.button>
          </div>
        </div>
      </div>
    );
  }

  const isStorybook = kidTemplate === 'storybook';

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
          <button
            type="button"
            onClick={() => setPlayMode('count')}
            className={`min-h-[46px] px-5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              playMode === 'count'
                ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-sm border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isUrdu ? 'گنیں' : 'Count'}
          </button>
          <button
            type="button"
            onClick={() => setPlayMode('quiz')}
            className={`min-h-[46px] px-5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              playMode === 'quiz'
                ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-sm border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isUrdu ? 'عدد چنیں' : 'Find It'}
          </button>
        </div>

        <span className="text-sm font-semibold text-[var(--text-secondary)] tabular-nums">
          {tappedIndices.length} / {targetCount}
        </span>
      </div>

      {/* Counting Stage (Tiles & Storybook Open-Book Spread) */}
      <div className="paper-sheet rounded-3xl p-6 sm:p-8 space-y-8">
        <div
          className={`grid grid-cols-1 lg:grid-cols-12 gap-8 items-center ${
            isStorybook ? 'lg:divide-x lg:divide-[var(--border-subtle)]' : ''
          }`}
        >
          {/* Left Page: Numeral Block & Audio Prompt */}
          <div
            className={`${
              isStorybook ? 'lg:col-span-5 lg:pe-6' : 'lg:col-span-4'
            } flex flex-col items-center text-center space-y-4`}
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => audioService.playLearningItem(currentItem)}
              className="wood-block w-full max-w-[220px] aspect-square rounded-3xl flex flex-col items-center justify-center p-5 cursor-pointer"
            >
              {playMode === 'quiz' && quizFeedback !== 'correct' ? (
                <span className="font-display text-7xl font-bold text-[var(--accent-primary)]">
                  ?
                </span>
              ) : (
                <>
                  <span
                    className={
                      isUrdu
                        ? 'font-urdu-tight text-8xl font-bold text-[var(--text-primary)] tabular-nums'
                        : 'font-display text-8xl font-bold text-[var(--text-primary)] tabular-nums'
                    }
                  >
                    {currentItem.symbol}
                  </span>
                  {languageMode === 'bilingual' && currentItem.secondarySymbol && (
                    <span className="font-urdu-tight text-3xl text-[var(--text-secondary)]">
                      {currentItem.secondarySymbol}
                    </span>
                  )}
                </>
              )}
            </motion.button>

            <div className="space-y-1">
              <h2
                className={
                  isUrdu
                    ? 'font-urdu-tight text-4xl font-bold text-[var(--text-primary)]'
                    : 'font-display text-3xl font-bold text-[var(--text-primary)]'
                }
              >
                {playMode === 'quiz' && quizFeedback !== 'correct'
                  ? isUrdu
                    ? 'کتنے ہیں؟'
                    : 'How many?'
                  : currentItem.label}
              </h2>
              {languageMode === 'bilingual' &&
                currentItem.bilingualGloss &&
                (playMode === 'count' || quizFeedback === 'correct') && (
                  <p className="font-urdu-tight text-2xl text-[var(--text-secondary)]">
                    {currentItem.bilingualGloss}
                  </p>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => audioService.playLearningItem(currentItem)}
                className="wood-block wood-block-primary min-h-[48px] px-5 rounded-xl text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>{isUrdu ? 'سنیں' : 'Hear'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenTraceForItem(currentItem)}
                className="wood-block min-h-[48px] px-4 rounded-xl text-[var(--text-primary)] font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <PenTool className="w-4 h-4 text-[var(--accent-guide)]" />
                <span>{isUrdu ? 'لکھیں' : 'Trace'}</span>
              </button>
            </div>
          </div>

          {/* Right Page: Tactile Countable Montessori Objects */}
          <div className={`${isStorybook ? 'lg:col-span-7 lg:ps-8' : 'lg:col-span-8'} space-y-6`}>
            <div className="bg-[var(--surface-wood)]/60 border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6">
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 sm:gap-4">
                {Array.from({ length: targetCount }).map((_, idx) => {
                  const tappedOrder = tappedIndices.indexOf(idx);
                  const isCounted = tappedOrder !== -1;
                  const itemPopups = floatingCounts.filter((f) => f.idx === idx);
                  return (
                    <motion.button
                      key={`${currentItem.id}-${idx}`}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      animate={isCounted ? { scale: [1, 1.12, 1.03] } : { scale: 1 }}
                      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                      onClick={() => handleTapObject(idx)}
                      className={`relative aspect-square rounded-2xl p-2.5 flex flex-col items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-guide)] ${
                        isCounted
                          ? 'bg-[var(--surface-paper)] border-2 border-[var(--accent-success)] shadow-sm'
                          : 'wood-block hover:border-[var(--accent-primary)]'
                      }`}
                    >
                      <MontessoriIllustration
                        visualKey={currentItem.visualKey}
                        customImageDataUrl={currentItem.customImageDataUrl}
                        label={`${currentItem.label} item ${idx + 1}`}
                        className="w-14 h-14 sm:w-16 sm:h-16"
                        triggerNonce={objectPlayNonces[idx] ?? 0}
                      />
                      {isCounted && (
                        <motion.span
                          initial={{ scale: 0.4, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 460, damping: 20 }}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[var(--accent-success-btn)] text-white text-xs font-bold flex items-center justify-center tabular-nums"
                        >
                          {tappedOrder + 1}
                        </motion.span>
                      )}
                      <AnimatePresence>
                        {itemPopups.map((popup) => (
                          <motion.span
                            key={popup.id}
                            initial={{ opacity: 0, y: 6, scale: 0.75 }}
                            animate={{ opacity: [0, 1, 0], y: -26, scale: 1.12 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.7, ease: 'easeOut' }}
                            className={`pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 font-extrabold text-[var(--accent-success)] drop-shadow-xs ${
                              isUrdu ? 'font-urdu-tight text-2xl' : 'font-display text-lg'
                            }`}
                          >
                            {popup.label}
                          </motion.span>
                        ))}
                      </AnimatePresence>
                    </motion.button>
                  );
                })}
              </div>

              {/* Bead Progress Bar in Count Mode */}
              {playMode === 'count' && (
                <div className="mt-6 pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    {Array.from({ length: targetCount }).map((_, idx) => {
                      const filled = idx < tappedIndices.length;
                      return (
                        <motion.span
                          key={idx}
                          animate={filled ? { scale: [1, 1.35, 1] } : { scale: 1 }}
                          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                          className={`w-4 h-4 rounded-full transition-colors ${
                            filled ? 'bg-[var(--accent-success)]' : 'bg-[var(--border-subtle)]'
                          }`}
                        />
                      );
                    })}
                  </div>

                  {allCounted ? (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="flex items-center gap-3"
                    >
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-success)]">
                        <CheckCircle2 className="w-5 h-5" />
                        <span>{isUrdu ? 'بہت خوب!' : `You counted ${targetCount}!`}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => goOffset(1)}
                        className="min-h-[44px] px-4 rounded-xl bg-[var(--accent-success-btn)] text-white text-sm font-semibold cursor-pointer inline-flex items-center gap-1"
                      >
                        <span>{isUrdu ? 'اگلا' : 'Next'}</span>
                        {isUrdu ? (
                          <ChevronLeft className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </button>
                    </motion.div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setTappedIndices([]);
                        setFloatingCounts([]);
                      }}
                      disabled={tappedIndices.length === 0}
                      className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isUrdu ? 'دوبارہ' : 'Reset'}</span>
                    </button>
                  )}
                </div>
              )}

              {/* Quiz 3-Choice Blocks */}
              {playMode === 'quiz' && (
                <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    {quizChoices.map((choice) => {
                      const picked = quizSelection === choice;
                      const isRight = picked && choice === targetCount;
                      const isWrong = picked && choice !== targetCount;
                      return (
                        <motion.button
                          key={`${choice}-${isWrong ? quizShakeNonce : 0}`}
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          animate={
                            isWrong
                              ? { x: [0, -6, 6, -4, 4, 0] }
                              : isRight
                              ? { scale: [1, 1.07, 1] }
                              : { scale: 1 }
                          }
                          transition={{ duration: 0.3 }}
                          onClick={() => handleQuizAnswer(choice)}
                          className={`wood-block min-h-[68px] rounded-2xl font-display text-2xl sm:text-3xl font-bold tabular-nums cursor-pointer transition-colors ${
                            isRight
                              ? 'wood-block-success text-white'
                              : isWrong
                              ? 'bg-[var(--surface-wood)] text-[var(--text-secondary)] border-[var(--accent-primary)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {formatNumeral(choice)}
                        </motion.button>
                      );
                    })}
                  </div>

                  <AnimatePresence>
                    {quizFeedback === 'correct' && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className="flex items-center justify-between gap-3 bg-[var(--surface-paper)] border border-[var(--accent-success)] rounded-xl px-4 py-3"
                      >
                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent-success)]">
                          <CheckCircle2 className="w-5 h-5" />
                          <span>{isUrdu ? 'شاباش!' : `Great! ${targetCount}!`}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => goOffset(1)}
                          className="min-h-[44px] px-4 rounded-lg bg-[var(--accent-success-btn)] text-white text-sm font-semibold cursor-pointer"
                        >
                          {isUrdu ? 'اگلا' : 'Next'}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {quizFeedback === 'try-again' && (
                    <p className="text-sm font-medium text-[var(--accent-primary)]">
                      {isUrdu ? 'دوبارہ گنیں!' : 'Try counting again!'}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Prev / Next Bar (RTL-mirrored in Urdu) */}
        <div
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4"
        >
          <button
            type="button"
            onClick={() => goOffset(-1)}
            className="wood-block min-h-[54px] px-6 rounded-2xl text-[var(--text-primary)] font-semibold text-base inline-flex items-center gap-2 cursor-pointer"
          >
            {isUrdu ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
            <span>{isUrdu ? 'پچھلا' : 'Back'}</span>
          </button>

          <button
            type="button"
            onClick={() => goOffset(1)}
            className="wood-block min-h-[54px] px-6 rounded-2xl text-[var(--text-primary)] font-semibold text-base inline-flex items-center gap-2 cursor-pointer"
          >
            <span>{isUrdu ? 'اگلا' : 'Next'}</span>
            {isUrdu ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Horizontal Number Rail (1-10) */}
      <div
        dir={isUrdu ? 'rtl' : 'ltr'}
        className="wood-tray rounded-2xl p-3 overflow-x-auto no-scrollbar"
      >
        <div className="flex items-center gap-2.5 min-w-max">
          {countingItems.map((item, idx) => {
            const active = idx === selectedIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedIndex(idx);
                  audioService.playWoodTap(idx % 7);
                }}
                className={`min-w-[54px] min-h-[54px] px-3 rounded-xl font-bold tabular-nums transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                  active
                    ? 'bg-[var(--accent-success-btn)] text-white shadow-[0_2px_0_var(--accent-success-shadow)]'
                    : 'bg-[var(--surface-paper)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent-success)]'
                } ${isUrdu ? 'font-urdu-tight text-2xl' : 'font-display text-xl'}`}
              >
                {item.symbol}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
