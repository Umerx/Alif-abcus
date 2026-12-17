import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, Hash, PenTool } from 'lucide-react';
import {
  ChildView,
  DisplayLanguageMode,
  KidTemplateId,
  LearningItem,
  TracePath,
} from '../types/curriculum';

const HERO_IMG = '/src/assets/images/montessori_hero_desk_1796412172431.jpg';
const ALPHA_IMG = '/src/assets/images/montessori_alphabet_blocks_1796412172569.jpg';
const TRACE_IMG = '/src/assets/images/montessori_tracing_board_1796412171995.jpg';
const COUNT_IMG = '/src/assets/images/montessori_counting_beads_1796412173982.jpg';

interface Props {
  languageMode: DisplayLanguageMode;
  kidTemplate: KidTemplateId;
  items: LearningItem[];
  traces: TracePath[];
  onNavigate: (view: ChildView) => void;
}

interface ActivityTile {
  view: ChildView;
  title: string;
  shortTitle: string;
  urduTitle: string;
  urduShort: string;
  emblemEn: string;
  emblemUr: string;
  image: string;
  icon: React.ReactNode;
  accentClass: string;
  buttonClass: string;
}

export const HomeDesk: React.FC<Props> = ({
  languageMode,
  kidTemplate,
  onNavigate,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const isUrduPrimary = languageMode === 'ur';
  const isBilingual = languageMode === 'bilingual';

  const activities: ActivityTile[] = [
    {
      view: 'learn',
      title: 'Letters & Words',
      shortTitle: 'Letters',
      urduTitle: 'حروف اور الفاظ',
      urduShort: 'حروف',
      emblemEn: 'ABC',
      emblemUr: 'ا ب پ',
      image: ALPHA_IMG,
      icon: <BookOpen className="w-7 h-7" />,
      accentClass: 'text-[var(--accent-primary)]',
      buttonClass: 'wood-block-primary text-white',
    },
    {
      view: 'trace',
      title: 'Tracing',
      shortTitle: 'Trace',
      urduTitle: 'لکھائی',
      urduShort: 'لکھائی',
      emblemEn: 'Aa',
      emblemUr: 'لکھیں',
      image: TRACE_IMG,
      icon: <PenTool className="w-7 h-7" />,
      accentClass: 'text-[var(--accent-guide)]',
      buttonClass: 'wood-block-guide text-white',
    },
    {
      view: 'count',
      title: 'Counting',
      shortTitle: 'Count',
      urduTitle: 'گنتی',
      urduShort: 'گنتی',
      emblemEn: '123',
      emblemUr: '۱۲۳',
      image: COUNT_IMG,
      icon: <Hash className="w-7 h-7" />,
      accentClass: 'text-[var(--accent-success)]',
      buttonClass: 'wood-block-success text-white',
    },
  ];

  // =========================================================================
  // TEMPLATE 3: TODDLER FOCUS (Ultra-minimal 3 giant touch blocks, zero clutter)
  // =========================================================================
  if (kidTemplate === 'toddler') {
    return (
      <div
        dir={isUrduPrimary ? 'rtl' : 'ltr'}
        className="max-w-4xl mx-auto py-2 sm:py-6 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
          {activities.map((act, idx) => (
            <motion.button
              key={act.view}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onNavigate(act.view)}
              className="wood-block min-h-[190px] sm:min-h-[290px] rounded-3xl p-6 flex flex-col items-center justify-center gap-4 text-center cursor-pointer hover:border-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-guide)]"
            >
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-[var(--surface-wood)] border border-[var(--border-subtle)] flex flex-col items-center justify-center gap-1">
                <span className={act.accentClass}>{act.icon}</span>
                <span
                  className={
                    isUrduPrimary
                      ? 'font-urdu-tight text-2xl font-bold text-[var(--text-primary)]'
                      : 'font-display text-2xl font-bold text-[var(--text-primary)]'
                  }
                >
                  {isUrduPrimary ? act.emblemUr : act.emblemEn}
                </span>
              </div>

              <div className="space-y-1">
                <span
                  className={
                    isUrduPrimary
                      ? 'font-urdu-tight text-4xl font-bold text-[var(--text-primary)] block'
                      : 'font-display text-3xl font-bold text-[var(--text-primary)] block'
                  }
                >
                  {isUrduPrimary ? act.urduShort : act.shortTitle}
                </span>
                {isBilingual && (
                  <span className="font-urdu-tight text-2xl text-[var(--text-secondary)] block">
                    {act.urduShort}
                  </span>
                )}
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // TEMPLATE 2: STORYBOOK STAGE (Warm open-book spread with 3 calm chapters)
  // =========================================================================
  if (kidTemplate === 'storybook') {
    return (
      <section
        dir={isUrduPrimary ? 'rtl' : 'ltr'}
        className="paper-sheet rounded-3xl p-5 sm:p-8 lg:p-10"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Book Left Page: Framed Welcome Illustration */}
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-wood)]">
              {!failedImages.hero ? (
                <img
                  src={HERO_IMG}
                  alt="Montessori wooden learning desk"
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((prev) => ({ ...prev, hero: true }))}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                  <span className="font-display text-5xl font-bold text-[var(--accent-primary)]">
                    A · ا · ۱
                  </span>
                </div>
              )}
            </div>

            <div className="text-center lg:text-start space-y-1">
              {isUrduPrimary ? (
                <h1 className="font-urdu-tight text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
                  آج کون سا سبق پڑھیں؟
                </h1>
              ) : (
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                  Pick a Story to Begin
                </h1>
              )}
              {isBilingual && (
                <p className="font-urdu-tight text-2xl text-[var(--text-secondary)]">
                  آج کون سا سبق پڑھیں؟
                </p>
              )}
            </div>
          </div>

          {/* Book Right Page: 3 Calm Chapter Buttons */}
          <div className="lg:col-span-6 lg:border-s lg:border-[var(--border-subtle)] lg:ps-8 space-y-4">
            {activities.map((act, idx) => (
              <motion.button
                key={act.view}
                type="button"
                initial={{ opacity: 0, x: isUrduPrimary ? -10 : 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onNavigate(act.view)}
                className="wood-block w-full rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-4 text-start cursor-pointer hover:border-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-guide)]"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-20 h-16 sm:w-24 sm:h-20 rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-wood)] shrink-0">
                    {!failedImages[act.view] ? (
                      <img
                        src={act.image}
                        alt={act.title}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedImages((prev) => ({ ...prev, [act.view]: true }))}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className={`w-full h-full flex items-center justify-center ${act.accentClass}`}>
                        {act.icon}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <span
                      className={
                        isUrduPrimary
                          ? 'font-urdu-tight text-2xl sm:text-3xl font-bold text-[var(--text-primary)] block truncate'
                          : 'font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] block truncate'
                      }
                    >
                      {isUrduPrimary ? act.urduTitle : act.title}
                    </span>
                    {isBilingual && (
                      <span className="font-urdu-tight text-xl text-[var(--text-secondary)] block truncate">
                        {act.urduTitle}
                      </span>
                    )}
                  </div>
                </div>

                <div className="w-11 h-11 rounded-xl bg-[var(--surface-wood)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                  <ArrowRight
                    className={`w-5 h-5 ${act.accentClass} ${isUrduPrimary ? 'rotate-180' : ''}`}
                  />
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // TEMPLATE 1: PICTURE-FIRST BIG TILES (Default — Oversized Illustrated Boards)
  // =========================================================================
  return (
    <div dir={isUrduPrimary ? 'rtl' : 'ltr'} className="space-y-6">
      <div className="text-center sm:text-start space-y-1">
        {isUrduPrimary ? (
          <h1 className="font-urdu-tight text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
            آج کیا سیکھیں؟
          </h1>
        ) : (
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            What shall we play today?
          </h1>
        )}
        {isBilingual && (
          <p className="font-urdu-tight text-2xl text-[var(--text-secondary)]">
            آج کیا سیکھیں؟
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {activities.map((act, idx) => (
          <motion.button
            key={act.view}
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onNavigate(act.view)}
            className="wood-block group text-start rounded-3xl overflow-hidden flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-guide)]"
          >
            <div className="relative aspect-[4/3] w-full bg-[var(--surface-wood)] overflow-hidden border-b border-[var(--border-subtle)]">
              {!failedImages[act.view] ? (
                <img
                  src={act.image}
                  alt={act.title}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((prev) => ({ ...prev, [act.view]: true }))}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              ) : (
                <div className={`w-full h-full flex items-center justify-center ${act.accentClass}`}>
                  {act.icon}
                </div>
              )}

              {/* Tactile Corner Symbol Tile */}
              <div className="absolute bottom-3 start-3 px-3.5 py-1.5 rounded-2xl bg-[var(--surface-paper)]/95 border border-[var(--border-subtle)] shadow-sm">
                <span
                  className={
                    isUrduPrimary
                      ? 'font-urdu-tight text-xl font-bold text-[var(--text-primary)]'
                      : 'font-display text-lg font-bold text-[var(--text-primary)]'
                  }
                >
                  {isUrduPrimary ? act.emblemUr : act.emblemEn}
                </span>
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={
                      isUrduPrimary
                        ? 'font-urdu-tight text-3xl font-bold text-[var(--text-primary)]'
                        : 'font-display text-2xl font-bold text-[var(--text-primary)]'
                    }
                  >
                    {isUrduPrimary ? act.urduTitle : act.title}
                  </span>
                  <span className={`${act.accentClass} shrink-0`}>{act.icon}</span>
                </div>

                {isBilingual && (
                  <p className="font-urdu-tight text-xl text-[var(--text-secondary)]">
                    {act.urduTitle}
                  </p>
                )}
              </div>

              <div
                className={`min-h-[50px] px-4 rounded-2xl font-semibold text-base flex items-center justify-between ${act.buttonClass}`}
              >
                <span>{isUrduPrimary ? 'شروع کریں' : 'Play'}</span>
                <ArrowRight
                  className={`w-5 h-5 ${isUrduPrimary ? 'rotate-180' : ''}`}
                />
              </div>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
};
