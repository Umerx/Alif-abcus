import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eraser,
  Hand,
  LayoutGrid,
  Maximize2,
  Minimize2,
  PanelLeft,
  PanelRight,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  CanvasAspectMode,
  DisplayLanguageMode,
  KidTemplateId,
  LearningItem,
  NormalizedPoint,
  StrokeWidthPreset,
  TracePath,
  TracingStage,
} from '../types/curriculum';
import {
  buildStrokeArcTable,
  denormalizePoint,
  distance,
  getStrokeFinishThreshold,
  getStrokeVisualMetrics,
  normalizePoint,
  projectForwardOnArcTable,
  sampleArcTableAt,
  sliceArcTable,
  StrokeArcTable,
} from '../services/traceGeometry';
import { audioService } from '../services/audioService';
import {
  attachCanvasThemeSync,
  CanvasThemePalette,
  readCanvasThemePalette,
} from '../services/canvasThemeSync';
import { MontessoriIllustration } from './MontessoriIllustration';

interface Props {
  languageMode: DisplayLanguageMode;
  kidTemplate: KidTemplateId;
  items: LearningItem[];
  traces: TracePath[];
  guideOpacity: number;
  initialItemId?: string | null;
  onClearInitialItem?: () => void;
  handedness: 'right' | 'left';
  onChangeHandedness: (handedness: 'right' | 'left') => void;
  tracingStage: TracingStage;
  onChangeTracingStage: (stage: TracingStage) => void;
  strokeWidthPreset: StrokeWidthPreset;
  onChangeStrokeWidthPreset: (preset: StrokeWidthPreset) => void;
  isFocusMode: boolean;
  onToggleFocusMode: (next: boolean) => void;
}

const STAGE_OPTIONS: Array<{
  id: TracingStage;
  label: string;
  shortLabel: string;
  urLabel: string;
  hint: string;
}> = [
  {
    id: 'track',
    label: '1. Track',
    shortLabel: 'Track',
    urLabel: '۱۔ پٹری',
    hint: 'Drag the glowing arrow puck along the letter track.',
  },
  {
    id: 'corridor',
    label: '2. Corridor',
    shortLabel: 'Corridor',
    urLabel: '۲۔ رہنما',
    hint: 'Draw freely inside the soft letter corridor.',
  },
  {
    id: 'freehand',
    label: '3. Freehand',
    shortLabel: 'Freehand',
    urLabel: '۳۔ آزاد',
    hint: 'Write independently over the faint ruled guide.',
  },
];

const IDLE_HINT_DELAY_MS = 3200;

interface SparkParticle {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface RippleEffect {
  nx: number;
  ny: number;
  life: number;
  maxLife: number;
  color: string;
}

/**
 * Draws a friendly, crisp vector pointing hand on canvas for the idle hint cue.
 */
function drawCanvasPointerHand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  alpha: number,
  fillColor: string,
  strokeColor: string
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Subtle drop shadow for legibility over any theme surface
  ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;

  // Stylized pointing index finger + soft rounded palm (tip anchored near (0, 0))
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(5, -2, 6, 4);
  ctx.lineTo(7, 13);
  ctx.quadraticCurveTo(11, 11, 13, 15);
  ctx.quadraticCurveTo(17, 13, 19, 17);
  ctx.quadraticCurveTo(23, 16, 24, 21);
  ctx.lineTo(24, 28);
  ctx.quadraticCurveTo(23, 37, 13, 38);
  ctx.lineTo(6, 38);
  ctx.quadraticCurveTo(-4, 37, -7, 28);
  ctx.lineTo(-10, 21);
  ctx.quadraticCurveTo(-12, 16, -7, 15);
  ctx.quadraticCurveTo(-4, 15, -3, 18);
  ctx.lineTo(-3, 5);
  ctx.quadraticCurveTo(-3, 0, 0, 0);
  ctx.closePath();

  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = strokeColor;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Subtle finger crease lines
  ctx.beginPath();
  ctx.moveTo(7, 15);
  ctx.lineTo(7, 21);
  ctx.moveTo(13, 16);
  ctx.lineTo(13, 22);
  ctx.moveTo(19, 18);
  ctx.lineTo(19, 23);
  ctx.lineWidth = 1.4;
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 0.45));
  ctx.stroke();

  ctx.restore();
}

export const GuidedTracingStudio: React.FC<Props> = ({
  languageMode,
  kidTemplate,
  items,
  traces,
  guideOpacity,
  initialItemId,
  onClearInitialItem,
  handedness,
  onChangeHandedness,
  tracingStage,
  onChangeTracingStage,
  strokeWidthPreset,
  onChangeStrokeWidthPreset,
  isFocusMode,
  onToggleFocusMode,
}) => {
  const [moduleFilter, setModuleFilter] = useState<'alphabet' | 'word' | 'counting'>('alphabet');
  const [selectedItemId, setSelectedItemId] = useState<string>('');

  // Alphabet -> Word pairing & floating retractable overlay drawer / mobile sheet
  const [wordLetterFilter, setWordLetterFilter] = useState<string | null>(null);
  const [returnLetterId, setReturnLetterId] = useState<string | null>(null);
  const [tabletDockTab, setTabletDockTab] = useState<'guide' | 'picker'>('guide');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showMobilePickerSheet, setShowMobilePickerSheet] = useState(false);
  const [mobileSheetTab, setMobileSheetTab] = useState<'picker' | 'guide'>('picker');

  // Guided tracing state (React state for UI + synced refs for 60fps canvas loop)
  const [activeStrokeIdx, setActiveStrokeIdx] = useState(0);
  const [completedAll, setCompletedAll] = useState(false);
  const [strokeProgressT, setStrokeProgressT] = useState(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [isSpeakingWord, setIsSpeakingWord] = useState(false);
  const [wordCueNonce, setWordCueNonce] = useState(0);

  // Refs for jitter-free 60fps canvas rendering without restarting RAF
  const activeStrokeIdxRef = useRef(0);
  const completedAllRef = useRef(false);
  const strokeProgressTRef = useRef(0);
  const isDrawingRef = useRef(false);
  const userStrokesRef = useRef<NormalizedPoint[][]>([]);
  const corridorSegmentsRef = useRef<NormalizedPoint[][]>([]);
  const liveStrokeRef = useRef<NormalizedPoint[]>([]);
  const lastInteractionAtRef = useRef<number>(performance.now());
  const offTrackFeedbackAtRef = useRef<number>(0);
  const lastOffTrackAudioAtRef = useRef<number>(0);
  const puckPulseAtRef = useRef<number>(0);
  const lastSparkMilestoneRef = useRef<number>(0);
  const speakPulseTimerRef = useRef<number | null>(null);

  const demoStateRef = useRef<{
    strokeIndex: number;
    t: number;
    active: boolean;
  }>({ strokeIndex: 0, t: 0, active: false });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paletteRef = useRef<CanvasThemePalette | null>(null);
  const rafRef = useRef<number | null>(null);
  const stripItemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const sparksRef = useRef<SparkParticle[]>([]);
  const ripplesRef = useRef<RippleEffect[]>([]);

  const traceMap = useMemo(() => {
    const map = new Map<string, TracePath>();
    for (const t of traces) {
      map.set(t.learningItemId, t);
    }
    return map;
  }, [traces]);

  const traceableItems = useMemo(() => {
    return items.filter((item) => {
      if (!item.isActive) return false;
      if (item.moduleType !== moduleFilter) return false;
      if (languageMode === 'en' && item.language !== 'en') return false;
      if (languageMode === 'ur' && item.language !== 'ur') return false;
      if (moduleFilter === 'word' && wordLetterFilter && item.linkedLetter !== wordLetterFilter) {
        return false;
      }
      return true;
    });
  }, [items, languageMode, moduleFilter, wordLetterFilter]);

  // Honor jump-to-item from Learn or Count module
  useEffect(() => {
    if (!initialItemId) return;
    const target = items.find((i) => i.id === initialItemId);
    if (target) {
      setWordLetterFilter(null);
      setReturnLetterId(null);
      setModuleFilter(target.moduleType);
      setSelectedItemId(target.id);
    }
    onClearInitialItem?.();
  }, [initialItemId, items, onClearInitialItem]);

  // Clear letter filter if switching language invalidates all items
  useEffect(() => {
    if (moduleFilter === 'word' && wordLetterFilter && traceableItems.length === 0) {
      setWordLetterFilter(null);
      setReturnLetterId(null);
    }
  }, [moduleFilter, wordLetterFilter, traceableItems.length]);

  // Ensure selectedItemId stays valid
  useEffect(() => {
    if (traceableItems.length === 0) {
      setSelectedItemId('');
      return;
    }
    if (!traceableItems.some((i) => i.id === selectedItemId)) {
      setSelectedItemId(traceableItems[0].id);
    }
  }, [traceableItems, selectedItemId]);

  const currentItem = useMemo(
    () => traceableItems.find((i) => i.id === selectedItemId) ?? traceableItems[0],
    [traceableItems, selectedItemId]
  );

  // Scroll active quick-switch chip smoothly into view
  useEffect(() => {
    if (!currentItem) return;
    const el = stripItemRefs.current[currentItem.id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [currentItem]);

  // Words paired with the currently active alphabet letter (when tracing letters)
  const pairedWordsForCurrentLetter = useMemo(() => {
    if (!currentItem || currentItem.moduleType !== 'alphabet') return [];
    return items.filter(
      (i) =>
        i.isActive &&
        i.moduleType === 'word' &&
        i.language === currentItem.language &&
        i.linkedLetter === currentItem.symbol
    );
  }, [items, currentItem]);

  const primaryWordItem = useMemo(() => {
    if (!currentItem) return undefined;
    if (currentItem.moduleType === 'alphabet' && pairedWordsForCurrentLetter.length > 0) {
      return pairedWordsForCurrentLetter[0];
    }
    return currentItem;
  }, [currentItem, pairedWordsForCurrentLetter]);

  const currentTrace = currentItem ? traceMap.get(currentItem.id) : undefined;
  const activeCurveMode = currentTrace?.curveMode ?? 'catmull-rom';
  const canvasAspect: CanvasAspectMode =
    currentTrace?.canvasAspect ?? (currentItem?.moduleType === 'word' ? 'wide' : 'square');

  const orderedStrokes = useMemo(
    () =>
      currentTrace
        ? [...currentTrace.strokes].sort((a, b) => a.strokeIndex - b.strokeIndex)
        : [],
    [currentTrace]
  );

  // Precompute arc-length tables with smooth Catmull-Rom splines for every stroke
  const strokeArcTables = useMemo<StrokeArcTable[]>(
    () => orderedStrokes.map((s) => buildStrokeArcTable(s, activeCurveMode)),
    [orderedStrokes, activeCurveMode]
  );

  const activeStroke = orderedStrokes[activeStrokeIdx];
  const activeArcTable = strokeArcTables[activeStrokeIdx];
  const effectiveStage: TracingStage =
    orderedStrokes.length === 0
      ? 'freehand'
      : kidTemplate === 'toddler'
      ? 'track'
      : tracingStage;

  // Escape key closes floating drawer or mobile bottom sheet
  useEffect(() => {
    if (!isDrawerOpen && !showMobilePickerSheet) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDrawerOpen(false);
        setShowMobilePickerSheet(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen, showMobilePickerSheet]);

  // Keep refs mirrored for RAF rendering (live updates without restarting RAF)
  const renderContextRef = useRef({
    currentItem,
    currentTrace,
    orderedStrokes,
    strokeArcTables,
    effectiveStage,
    guideOpacity,
    strokeWidthPreset,
  });

  useEffect(() => {
    renderContextRef.current = {
      currentItem,
      currentTrace,
      orderedStrokes,
      strokeArcTables,
      effectiveStage,
      guideOpacity,
      strokeWidthPreset,
    };
  }, [
    currentItem,
    currentTrace,
    orderedStrokes,
    strokeArcTables,
    effectiveStage,
    guideOpacity,
    strokeWidthPreset,
  ]);

  const touchInteraction = useCallback(() => {
    lastInteractionAtRef.current = performance.now();
  }, []);

  const resetCanvas = useCallback(() => {
    activeStrokeIdxRef.current = 0;
    completedAllRef.current = false;
    strokeProgressTRef.current = 0;
    isDrawingRef.current = false;
    userStrokesRef.current = [];
    corridorSegmentsRef.current = [];
    liveStrokeRef.current = [];
    sparksRef.current = [];
    ripplesRef.current = [];
    lastSparkMilestoneRef.current = 0;
    offTrackFeedbackAtRef.current = 0;
    puckPulseAtRef.current = 0;
    demoStateRef.current.active = false;
    lastInteractionAtRef.current = performance.now();

    setActiveStrokeIdx(0);
    setCompletedAll(false);
    setStrokeProgressT(0);
    setIsDrawing(false);
    setIsDemoPlaying(false);
  }, []);

  useEffect(() => {
    resetCanvas();
  }, [currentItem?.id, tracingStage, resetCanvas]);

  const startDemo = useCallback(() => {
    if (orderedStrokes.length === 0) return;
    demoStateRef.current = { strokeIndex: 0, t: 0, active: true };
    lastInteractionAtRef.current = performance.now();
    setIsDemoPlaying(true);
  }, [orderedStrokes.length]);

  // Spoken bilingual tracing prompt + brief single-pass directional preview on item change
  useEffect(() => {
    if (!currentItem) return;

    const promptTimer = window.setTimeout(() => {
      audioService.playTracingPrompt(currentItem, pairedWordsForCurrentLetter[0]);
    }, 180);

    let demoTimer: number | undefined;
    if (effectiveStage !== 'freehand' && orderedStrokes.length > 0) {
      demoTimer = window.setTimeout(() => {
        startDemo();
      }, 280);
    }

    return () => {
      window.clearTimeout(promptTimer);
      if (demoTimer !== undefined) window.clearTimeout(demoTimer);
      audioService.stopAll();
    };
  }, [currentItem?.id, effectiveStage, orderedStrokes.length, startDemo]);

  // Clean up audio pulse timer on unmount
  useEffect(() => {
    return () => {
      if (speakPulseTimerRef.current !== null) {
        window.clearTimeout(speakPulseTimerRef.current);
      }
      audioService.stopAll();
    };
  }, []);

  const handlePlayBottomWordAudio = useCallback(() => {
    if (!primaryWordItem) return;
    touchInteraction();
    audioService.playLearningItem(primaryWordItem);
    setWordCueNonce((n) => n + 1);
    setIsSpeakingWord(true);
    if (speakPulseTimerRef.current !== null) {
      window.clearTimeout(speakPulseTimerRef.current);
    }
    speakPulseTimerRef.current = window.setTimeout(() => {
      setIsSpeakingWord(false);
    }, 850);
  }, [primaryWordItem, touchInteraction]);

  const spawnSparksAtPoint = useCallback(
    (pt: NormalizedPoint, count: number, spreadSpeed = 0.09) => {
      if (
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }
      const palette =
        paletteRef.current ??
        (canvasRef.current ? readCanvasThemePalette(canvasRef.current) : null);
      const colors = [
        palette?.traceStart ?? '#C86D3B',
        palette?.inkCompleted ?? '#3E7B5E',
        palette?.inkActive ?? '#1F4E78',
      ];
      for (let i = 0; i < count; i++) {
        const angle = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.7;
        const speed = spreadSpeed * (0.65 + Math.random() * 0.8);
        sparksRef.current.push({
          nx: pt.x,
          ny: pt.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.03,
          radius: 2.8 + Math.random() * 2.4,
          life: 0,
          maxLife: 0.38 + Math.random() * 0.18,
          color: colors[i % colors.length],
        });
      }
    },
    []
  );

  const spawnStrokeSparks = useCallback(
    (table: StrokeArcTable | undefined) => {
      if (!table || table.samples.length === 0) return;
      if (
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }

      const palette =
        paletteRef.current ??
        (canvasRef.current ? readCanvasThemePalette(canvasRef.current) : null);
      const colors = [
        palette?.traceStart ?? '#C86D3B',
        palette?.inkCompleted ?? '#3E7B5E',
        palette?.nuqtaAccent ?? '#B83B2A',
      ];

      if (table.isDot) {
        ripplesRef.current.push({
          nx: table.samples[0].x,
          ny: table.samples[0].y,
          life: 0,
          maxLife: 0.45,
          color: palette?.inkCompleted ?? '#3E7B5E',
        });
      }

      const count = 10;
      for (let i = 0; i < count; i++) {
        const t = table.isDot ? 0 : i / Math.max(1, count - 1);
        const basePt = table.isDot ? table.samples[0] : sampleArcTableAt(table, t).point;
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
        const speed = 0.08 + Math.random() * 0.12;
        sparksRef.current.push({
          nx: basePt.x,
          ny: basePt.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.05,
          radius: 3.5 + Math.random() * 2.5,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.18,
          color: colors[i % colors.length],
        });
      }
    },
    []
  );

  const completeActiveStroke = useCallback(() => {
    const idx = activeStrokeIdxRef.current;
    const tables = renderContextRef.current.strokeArcTables;
    const strokes = renderContextRef.current.orderedStrokes;
    const item = renderContextRef.current.currentItem;
    const table = tables[idx];

    spawnStrokeSparks(table);
    if (table?.isDot) {
      audioService.playDotPop();
    } else {
      audioService.playStrokeSuccess(idx);
    }

    liveStrokeRef.current = [];
    corridorSegmentsRef.current = [];
    strokeProgressTRef.current = 0;
    lastSparkMilestoneRef.current = 0;
    isDrawingRef.current = false;
    lastInteractionAtRef.current = performance.now();

    setStrokeProgressT(0);
    setIsDrawing(false);

    if (idx + 1 >= strokes.length) {
      completedAllRef.current = true;
      setCompletedAll(true);
      audioService.playCelebration();
      if (item) {
        window.setTimeout(() => audioService.playLearningItem(item), 460);
      }
    } else {
      const nextIdx = idx + 1;
      activeStrokeIdxRef.current = nextIdx;
      setActiveStrokeIdx(nextIdx);
    }
  }, [spawnStrokeSparks]);

  // Main 60fps Canvas Render Loop (with live data-theme MutationObserver palette sync)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let lastTime = performance.now();

    const drawPolylinePoints = (
      pts: NormalizedPoint[],
      width: number,
      height: number
    ) => {
      if (pts.length === 0) return;
      ctx.beginPath();
      pts.forEach((p, idx) => {
        const cp = denormalizePoint(p, width, height);
        if (idx === 0) ctx.moveTo(cp.x, cp.y);
        else ctx.lineTo(cp.x, cp.y);
      });
    };

    const drawArrowPuck = (
      x: number,
      y: number,
      angle: number,
      radius: number,
      fillColor: string,
      ringColor: string,
      pulseScale: number,
      isGrabbed: boolean
    ) => {
      ctx.save();
      ctx.translate(x, y);
      const scale = (isGrabbed ? 1.12 : 1) * pulseScale;
      ctx.scale(scale, scale);

      // Soft ground shadow
      ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
      ctx.shadowBlur = isGrabbed ? 14 : 9;
      ctx.shadowOffsetY = isGrabbed ? 4 : 2.5;

      // Chunky puck disk
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = ringColor;
      ctx.stroke();

      // Directional arrow chevron rotated along curve tangent
      ctx.rotate(angle);
      ctx.strokeStyle = '#FFFFFF';
      ctx.fillStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(2.8, radius * 0.14);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Arrow shaft + crisp arrowhead
      const s = radius * 0.48;
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, 0);
      ctx.lineTo(s * 0.65, 0);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(s * 0.92, 0);
      ctx.lineTo(s * 0.1, -s * 0.68);
      ctx.lineTo(s * 0.1, s * 0.68);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    };

    const drawMiniChevron = (
      x: number,
      y: number,
      angle: number,
      size: number,
      color: string,
      alpha: number
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-size * 0.5, -size * 0.65);
      ctx.lineTo(size * 0.45, 0);
      ctx.lineTo(-size * 0.5, size * 0.65);
      ctx.stroke();
      ctx.restore();
    };

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const {
        currentItem: item,
        currentTrace: trace,
        orderedStrokes: strokes,
        strokeArcTables: tables,
        effectiveStage: stage,
        guideOpacity: opacityVal,
        strokeWidthPreset: widthPreset,
      } = renderContextRef.current;

      const strokeIdx = activeStrokeIdxRef.current;
      const doneAll = completedAllRef.current;
      const progressT = strokeProgressTRef.current;
      const drawingNow = isDrawingRef.current;

      const palette = paletteRef.current ?? readCanvasThemePalette(canvas);
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(200, Math.round(rect.width));
      const height = Math.max(200, Math.round(rect.height));

      if (
        canvas.width !== Math.round(width * dpr) ||
        canvas.height !== Math.round(height * dpr)
      ) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = palette.canvasPaper;
      ctx.fillRect(0, 0, width, height);

      // 1. Montessori ruled guide lines
      ctx.strokeStyle = palette.canvasGrid;
      ctx.lineWidth = 1;
      [0.2, 0.5, 0.8].forEach((yRatio, i) => {
        ctx.beginPath();
        ctx.setLineDash(i === 1 ? [6, 6] : []);
        ctx.moveTo(20, height * yRatio);
        ctx.lineTo(width - 20, height * yRatio);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // 2. Background Character / Word Guide (aspect-safe for both square and wide boards)
      if (item) {
        const text = trace?.guideText ?? item.symbol;
        const scale = trace?.guideScale ?? 1.0;
        const isUrduItem = item.language === 'ur';
        const fontFamily =
          trace?.fontFamily ||
          item.fontFamilyOverride ||
          (isUrduItem
            ? "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif"
            : 'Outfit, sans-serif');

        const shortest = Math.min(width, height);
        let baseSize = shortest * 0.58;
        if (isUrduItem) {
          const widthFit =
            text.length >= 6
              ? width * 0.24
              : text.length >= 4
              ? width * 0.31
              : text.length > 1
              ? width * 0.4
              : shortest * 0.56;
          baseSize = Math.min(height * 0.6, widthFit);
        } else {
          const widthFit =
            text.length >= 8
              ? width * 0.14
              : text.length >= 6
              ? width * 0.18
              : text.length >= 4
              ? width * 0.24
              : text.length === 3
              ? width * 0.31
              : text.length === 2
              ? width * 0.44
              : shortest * 0.58;
          baseSize = Math.min(height * 0.62, widthFit);
        }

        const fontSize = Math.round(baseSize * scale * (isUrduItem ? 0.88 : 1));
        const adjustedOpacity =
          stage === 'track' ? Math.max(0.14, opacityVal * 0.72) : opacityVal;

        ctx.save();
        ctx.fillStyle = `rgba(${palette.guideTextRgb}, ${adjustedOpacity})`;
        ctx.font = `${isUrduItem ? '400' : '700'} ${fontSize}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, width / 2, isUrduItem ? height * 0.5 : height * 0.52);
        ctx.restore();
      }

      const metrics = getStrokeVisualMetrics(width, height, widthPreset);
      const {
        runwayOuterWidth,
        runwayInnerWidth,
        completedInkWidth,
        corridorInkWidth,
        freehandInkWidth,
        dashedGuideWidth,
        demoRibbonWidth,
        puckRadius,
        dotRadius,
        completedDotRadius,
        upcomingDotRadius,
      } = metrics;

      // 3. Draw Guided Stroke Paths (Stage 1: Track | Stage 2: Corridor)
      if (stage !== 'freehand' && strokes.length > 0) {
        // First pass: upcoming + completed strokes so active stroke always sits cleanly on top
        strokes.forEach((stroke, idx) => {
          const isCompleted = doneAll || idx < strokeIdx;
          const isCurrent = !doneAll && idx === strokeIdx;
          if (isCurrent) return;

          const table = tables[idx];
          if (!table || table.samples.length === 0) return;

          if (table.isDot) {
            const pt = denormalizePoint(table.samples[0], width, height);
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, isCompleted ? completedDotRadius : upcomingDotRadius, 0, Math.PI * 2);
            if (isCompleted) {
              ctx.fillStyle = palette.inkCompleted;
              ctx.fill();
            } else {
              ctx.save();
              ctx.globalAlpha = 0.22;
              ctx.fillStyle = palette.guideStroke;
              ctx.fill();
              ctx.globalAlpha = 0.4;
              ctx.strokeStyle = palette.guideStroke;
              ctx.lineWidth = 1.8;
              ctx.setLineDash([4, 4]);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();
            }
          } else {
            drawPolylinePoints(table.samples, width, height);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            if (isCompleted) {
              ctx.strokeStyle = palette.inkCompleted;
              ctx.lineWidth = completedInkWidth;
              ctx.stroke();
            } else {
              // Softly dimmed upcoming stroke for whole-letter context
              ctx.save();
              ctx.globalAlpha = 0.13;
              ctx.strokeStyle = palette.guideStroke;
              ctx.lineWidth = runwayInnerWidth * 0.85;
              ctx.stroke();

              ctx.globalAlpha = 0.34;
              ctx.strokeStyle = palette.guideStroke;
              ctx.lineWidth = Math.max(1.8, dashedGuideWidth * 0.85);
              ctx.setLineDash([5, 8]);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();
            }
          }

          // Quiet numbered badge on upcoming strokes
          if (!isCompleted && table.samples.length > 0) {
            const start = denormalizePoint(table.samples[0], width, height);
            ctx.save();
            ctx.beginPath();
            ctx.arc(start.x, start.y, 10, 0, Math.PI * 2);
            ctx.fillStyle = palette.surfaceWood;
            ctx.fill();
            ctx.strokeStyle = palette.borderStrong;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = palette.textSecondary;
            ctx.font = '700 10px "Outfit", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(idx + 1), start.x, start.y + 0.5);
            ctx.restore();
          }
        });

        // Second pass: Active Stroke Spotlight
        if (!doneAll && tables[strokeIdx]) {
          const activeTable = tables[strokeIdx];
          const offTrackElapsed = now - offTrackFeedbackAtRef.current;
          const showOffTrackFlash = offTrackElapsed >= 0 && offTrackElapsed < 420;
          const pulseElapsed = now - puckPulseAtRef.current;
          const isNudgePulsing = pulseElapsed >= 0 && pulseElapsed < 650;
          const gentlePulse = prefersReducedMotion ? 0 : 0.5 + 0.5 * Math.sin(now * 0.0055);

          if (activeTable.isDot) {
            const pt = denormalizePoint(activeTable.samples[0], width, height);

            // Outer pulsing halo inviting tap-to-stamp
            if (!prefersReducedMotion) {
              ctx.save();
              ctx.beginPath();
              ctx.arc(
                pt.x,
                pt.y,
                dotRadius + 5 + gentlePulse * (isNudgePulsing ? 10 : 5),
                0,
                Math.PI * 2
              );
              ctx.strokeStyle = palette.nuqtaAccent;
              ctx.lineWidth = isNudgePulsing ? 3.2 : 2.2;
              ctx.globalAlpha = 0.52 - gentlePulse * 0.3;
              ctx.stroke();
              ctx.restore();
            }

            // Soft glowing target disk
            ctx.save();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, dotRadius, 0, Math.PI * 2);
            ctx.fillStyle = palette.surfacePaper;
            ctx.fill();
            ctx.globalAlpha = 0.22;
            ctx.fillStyle = palette.nuqtaAccent;
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.strokeStyle = palette.nuqtaAccent;
            ctx.lineWidth = 2.8;
            ctx.setLineDash([5, 5]);
            ctx.stroke();
            ctx.setLineDash([]);

            // Inner stamp medallion
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, dotRadius * 0.54, 0, Math.PI * 2);
            ctx.fillStyle = palette.nuqtaAccent;
            ctx.fill();

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '700 12px "Outfit", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(strokeIdx + 1), pt.x, pt.y + 0.5);
            ctx.restore();
          } else {
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            if (stage === 'track') {
              // Precision hollow letter runway (slimmer shortest-edge-clamped width)
              drawPolylinePoints(activeTable.samples, width, height);
              ctx.save();
              ctx.globalAlpha = 0.32;
              ctx.strokeStyle = palette.guideStroke;
              ctx.lineWidth = runwayOuterWidth;
              ctx.stroke();
              ctx.restore();

              drawPolylinePoints(activeTable.samples, width, height);
              ctx.save();
              ctx.globalAlpha = 0.92;
              ctx.strokeStyle = palette.surfacePaper;
              ctx.lineWidth = runwayInnerWidth;
              ctx.stroke();
              ctx.restore();

              // Crisp dashed center guide track
              drawPolylinePoints(activeTable.samples, width, height);
              ctx.save();
              ctx.globalAlpha = 0.72;
              ctx.strokeStyle = palette.guideStroke;
              ctx.lineWidth = dashedGuideWidth;
              ctx.setLineDash([7, 9]);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();
            } else {
              // Stage 2: Translucent Corridor Runway
              drawPolylinePoints(activeTable.samples, width, height);
              ctx.save();
              ctx.globalAlpha = showOffTrackFlash ? 0.32 : 0.18;
              ctx.strokeStyle = showOffTrackFlash ? palette.nuqtaAccent : palette.guideStroke;
              ctx.lineWidth = runwayOuterWidth * 1.06;
              ctx.stroke();
              ctx.restore();

              drawPolylinePoints(activeTable.samples, width, height);
              ctx.save();
              ctx.globalAlpha = 0.7;
              ctx.strokeStyle = showOffTrackFlash ? palette.nuqtaAccent : palette.guideStroke;
              ctx.lineWidth = Math.max(1.8, dashedGuideWidth * 0.9);
              ctx.setLineDash([6, 8]);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();
            }

            // Subtle directional chevrons ahead of current progress
            const chevronSize = Math.max(4.5, Math.min(6.8, runwayInnerWidth * 0.24));
            const chevronSteps = activeTable.totalLength > 0.45 ? 4 : 2;
            for (let c = 1; c <= chevronSteps; c++) {
              const ct = progressT + ((1 - progressT) * c) / (chevronSteps + 1);
              if (ct <= progressT + 0.08 || ct >= 0.94) continue;
              const sample = sampleArcTableAt(activeTable, ct);
              const cp = denormalizePoint(sample.point, width, height);
              drawMiniChevron(cp.x, cp.y, sample.angle, chevronSize, palette.guideStroke, 0.58);
            }

            // End-cap goal badge at t = 1
            const endSample = sampleArcTableAt(activeTable, 1);
            const endPos = denormalizePoint(endSample.point, width, height);
            const endRadius = Math.max(6.5, Math.min(9.5, runwayInnerWidth * 0.32));
            ctx.save();
            ctx.beginPath();
            ctx.arc(endPos.x, endPos.y, endRadius, 0, Math.PI * 2);
            ctx.fillStyle = palette.surfacePaper;
            ctx.fill();
            ctx.strokeStyle = palette.traceEnd;
            ctx.lineWidth = 2.2;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(endPos.x, endPos.y, endRadius * 0.4, 0, Math.PI * 2);
            ctx.fillStyle = palette.traceEnd;
            ctx.fill();
            ctx.restore();

            // Filled progress ribbon behind the puck (0 -> progressT)
            if (progressT > 0.008) {
              const filledSlice = sliceArcTable(activeTable, 0, progressT);
              if (filledSlice.length >= 2) {
                drawPolylinePoints(filledSlice, width, height);
                ctx.save();
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = palette.inkActive;
                ctx.globalAlpha = stage === 'track' ? 0.96 : 0.28;
                ctx.lineWidth = stage === 'track' ? completedInkWidth : runwayInnerWidth * 0.85;
                ctx.stroke();
                ctx.restore();
              }
            }

            // Stage 2: Draw preserved user corridor segments + live freehand brush
            if (stage === 'corridor') {
              const drawCorridorInk = (pts: NormalizedPoint[]) => {
                if (pts.length === 0) return;
                ctx.save();
                ctx.strokeStyle = palette.inkActive;
                ctx.fillStyle = palette.inkActive;
                ctx.lineWidth = corridorInkWidth;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                if (pts.length === 1) {
                  const p = denormalizePoint(pts[0], width, height);
                  ctx.beginPath();
                  ctx.arc(p.x, p.y, corridorInkWidth * 0.5, 0, Math.PI * 2);
                  ctx.fill();
                } else {
                  drawPolylinePoints(pts, width, height);
                  ctx.stroke();
                }
                ctx.restore();
              };
              corridorSegmentsRef.current.forEach(drawCorridorInk);
              if (liveStrokeRef.current.length > 0) {
                drawCorridorInk(liveStrokeRef.current);
              }
            }

            // Draggable Arrow Puck (Stage 1) OR Resume Marker (Stage 2)
            const currentSample = sampleArcTableAt(activeTable, progressT);
            const puckPos = denormalizePoint(currentSample.point, width, height);

            // Calm pulsing halo when parked/waiting or nudged
            if (!drawingNow && !prefersReducedMotion) {
              const haloRadius =
                (stage === 'track' ? puckRadius : puckRadius * 0.74) +
                5 +
                gentlePulse * (isNudgePulsing ? 11 : 5);
              ctx.save();
              ctx.beginPath();
              ctx.arc(puckPos.x, puckPos.y, haloRadius, 0, Math.PI * 2);
              ctx.strokeStyle = palette.traceStart;
              ctx.lineWidth = isNudgePulsing ? 3.2 : 2.1;
              ctx.globalAlpha = (isNudgePulsing ? 0.65 : 0.45) - gentlePulse * 0.25;
              ctx.stroke();
              ctx.restore();
            }

            const nudgeScale = isNudgePulsing
              ? 1 + 0.12 * Math.sin((pulseElapsed / 650) * Math.PI * 2)
              : 1;

            if (stage === 'track') {
              drawArrowPuck(
                puckPos.x,
                puckPos.y,
                currentSample.angle,
                puckRadius,
                palette.traceStart,
                palette.surfacePaper,
                nudgeScale,
                drawingNow
              );
            } else if (!drawingNow) {
              // Stage 2 parked resume arrow marker
              drawArrowPuck(
                puckPos.x,
                puckPos.y,
                currentSample.angle,
                Math.max(13, puckRadius * 0.74),
                palette.traceStart,
                palette.surfacePaper,
                nudgeScale,
                false
              );
            }
          }
        }
      }

      // 4. Stage 3 Freehand Ink Strokes
      if (stage === 'freehand') {
        const drawFreehandPolyline = (pts: NormalizedPoint[]) => {
          if (pts.length === 0) return;
          ctx.save();
          ctx.strokeStyle = palette.inkActive;
          ctx.fillStyle = palette.inkActive;
          ctx.lineWidth = freehandInkWidth;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          if (pts.length === 1) {
            const p = denormalizePoint(pts[0], width, height);
            ctx.beginPath();
            ctx.arc(p.x, p.y, freehandInkWidth * 0.52, 0, Math.PI * 2);
            ctx.fill();
          } else {
            drawPolylinePoints(pts, width, height);
            ctx.stroke();
          }
          ctx.restore();
        };

        userStrokesRef.current.forEach(drawFreehandPolyline);
        if (liveStrokeRef.current.length > 0) {
          drawFreehandPolyline(liveStrokeRef.current);
        }
      }

      // 5. Animated Stroke Guidance Demo Pointer
      if (demoStateRef.current.active && tables.length > 0) {
        const dState = demoStateRef.current;
        const table = tables[dState.strokeIndex];
        if (table) {
          const speed = table.isDot ? 1.55 : 0.78;
          dState.t += dt * speed;

          if (dState.t >= 1.12) {
            if (dState.strokeIndex + 1 < tables.length) {
              dState.strokeIndex += 1;
              dState.t = 0;
            } else {
              dState.active = false;
              lastInteractionAtRef.current = performance.now();
              setIsDemoPlaying(false);
            }
          }

          const clampedT = Math.min(1, dState.t);
          const sample = sampleArcTableAt(table, clampedT);
          const pos = denormalizePoint(sample.point, width, height);

          if (!table.isDot && table.samples.length > 1) {
            const ribbon = sliceArcTable(table, 0, clampedT);
            if (ribbon.length >= 2) {
              drawPolylinePoints(ribbon, width, height);
              ctx.save();
              ctx.globalAlpha = 0.55;
              ctx.strokeStyle = palette.traceStart;
              ctx.lineWidth = demoRibbonWidth;
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.stroke();
              ctx.restore();
            }
          }

          drawArrowPuck(
            pos.x,
            pos.y,
            sample.angle,
            Math.max(15, puckRadius * 0.86),
            palette.traceStart,
            palette.surfacePaper,
            1,
            true
          );
        }
      }

      // 6. Animated Idle Hand Hint (after 3.2s of inactivity in Track or Corridor)
      const idleElapsed = now - lastInteractionAtRef.current;
      if (
        !doneAll &&
        !drawingNow &&
        !demoStateRef.current.active &&
        stage !== 'freehand' &&
        tables[strokeIdx] &&
        idleElapsed >= IDLE_HINT_DELAY_MS
      ) {
        const activeTable = tables[strokeIdx];
        const fadeIn = Math.min(1, (idleElapsed - IDLE_HINT_DELAY_MS) / 260);

        if (activeTable.isDot) {
          const dotPt = denormalizePoint(activeTable.samples[0], width, height);
          if (prefersReducedMotion) {
            drawCanvasPointerHand(
              ctx,
              dotPt.x + 8,
              dotPt.y + 12,
              0.92,
              fadeIn * 0.9,
              palette.surfacePaper,
              palette.traceStart
            );
          } else {
            const cycle = ((idleElapsed - IDLE_HINT_DELAY_MS) % 1400) / 1400;
            const tapDip = Math.sin(cycle * Math.PI);
            const handOffset = (1 - tapDip) * 14;

            if (cycle > 0.35 && cycle < 0.78) {
              const rProgress = (cycle - 0.35) / 0.43;
              ctx.save();
              ctx.beginPath();
              ctx.arc(dotPt.x, dotPt.y, 14 + rProgress * 22, 0, Math.PI * 2);
              ctx.strokeStyle = palette.nuqtaAccent;
              ctx.lineWidth = 2.5;
              ctx.globalAlpha = (1 - rProgress) * 0.6 * fadeIn;
              ctx.stroke();
              ctx.restore();
            }

            drawCanvasPointerHand(
              ctx,
              dotPt.x + 4 + handOffset * 0.35,
              dotPt.y + 8 + handOffset,
              0.95,
              fadeIn * 0.95,
              palette.surfacePaper,
              palette.nuqtaAccent
            );
          }
        } else {
          const sliceEndT = Math.min(1, progressT + Math.max(0.22, (1 - progressT) * 0.35));
          if (prefersReducedMotion) {
            const anchor = sampleArcTableAt(activeTable, progressT);
            const anchorPos = denormalizePoint(anchor.point, width, height);
            drawCanvasPointerHand(
              ctx,
              anchorPos.x + 6,
              anchorPos.y + 12,
              0.92,
              fadeIn * 0.9,
              palette.surfacePaper,
              palette.traceStart
            );
          } else {
            const cycleMs = 1750;
            const phase = ((idleElapsed - IDLE_HINT_DELAY_MS) % cycleMs) / cycleMs;
            // 0..0.72 glide forward along remaining stroke, 0.72..1.0 soft fade reset
            const movePhase = Math.min(1, phase / 0.72);
            const eased =
              movePhase < 0.5
                ? 2 * movePhase * movePhase
                : 1 - Math.pow(-2 * movePhase + 2, 2) / 2;
            const cycleAlpha =
              phase < 0.1
                ? phase / 0.1
                : phase > 0.76
                ? Math.max(0, 1 - (phase - 0.76) / 0.24)
                : 1;

            const hintT = progressT + (sliceEndT - progressT) * eased;
            const previewSlice = sliceArcTable(activeTable, progressT, hintT);
            if (previewSlice.length >= 2) {
              drawPolylinePoints(previewSlice, width, height);
              ctx.save();
              ctx.globalAlpha = fadeIn * cycleAlpha * 0.36;
              ctx.strokeStyle = palette.traceStart;
              ctx.lineWidth = Math.max(9, demoRibbonWidth * 0.9);
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.stroke();
              ctx.restore();
            }

            const handSample = sampleArcTableAt(activeTable, hintT);
            const handPos = denormalizePoint(handSample.point, width, height);
            drawCanvasPointerHand(
              ctx,
              handPos.x + 2,
              handPos.y + 8,
              0.96,
              fadeIn * cycleAlpha * 0.94,
              palette.surfacePaper,
              palette.traceStart
            );
          }
        }
      }

      // 7. Dot-Pop Ripples
      if (ripplesRef.current.length > 0) {
        const nextRipples: RippleEffect[] = [];
        for (const rp of ripplesRef.current) {
          rp.life += dt;
          if (rp.life >= rp.maxLife) continue;
          const p = rp.life / rp.maxLife;
          ctx.save();
          ctx.beginPath();
          ctx.arc(rp.nx * width, rp.ny * height, 14 + p * 38, 0, Math.PI * 2);
          ctx.strokeStyle = rp.color;
          ctx.lineWidth = 3 * (1 - p * 0.6);
          ctx.globalAlpha = Math.max(0, (1 - p) * 0.75);
          ctx.stroke();
          ctx.restore();
          nextRipples.push(rp);
        }
        ripplesRef.current = nextRipples;
      }

      // 8. Calm Progress & Completion Sparks
      if (sparksRef.current.length > 0) {
        const nextSparks: SparkParticle[] = [];
        for (const sp of sparksRef.current) {
          const nextLife = sp.life + dt;
          if (nextLife >= sp.maxLife) continue;
          sp.life = nextLife;
          sp.nx += sp.vx * dt;
          sp.ny += sp.vy * dt;
          sp.vy += 0.14 * dt;
          const progress = sp.life / sp.maxLife;
          const alpha = Math.max(0, 1 - progress);
          const px = sp.nx * width;
          const py = sp.ny * height;
          const r = sp.radius * (1 - progress * 0.4);
          ctx.save();
          ctx.globalAlpha = alpha * 0.85;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(1, r), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          nextSparks.push(sp);
        }
        sparksRef.current = nextSparks;
      }

      ctx.restore();
      rafRef.current = requestAnimationFrame(drawFrame);
    };

    const detachThemeSync = attachCanvasThemeSync(canvas, (nextPalette) => {
      paletteRef.current = nextPalette;
    });

    rafRef.current = requestAnimationFrame(drawFrame);
    return () => {
      detachThemeSync();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isFocusMode, kidTemplate]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    touchInteraction();

    if (demoStateRef.current.active) {
      demoStateRef.current.active = false;
      setIsDemoPlaying(false);
    }

    const pt = normalizePoint(e.clientX, e.clientY, canvas.getBoundingClientRect());

    // Stage 3: Freehand Practice
    if (effectiveStage === 'freehand') {
      isDrawingRef.current = true;
      liveStrokeRef.current = [pt];
      setIsDrawing(true);
      return;
    }

    if (completedAllRef.current || !activeArcTable) return;

    // Dot / Nuqta stamp interaction (Stages 1 & 2)
    if (activeArcTable.isDot) {
      if (distance(pt, activeArcTable.samples[0]) <= 0.21) {
        completeActiveStroke();
      } else {
        puckPulseAtRef.current = performance.now();
        audioService.playGentleNudge();
      }
      return;
    }

    const currentT = strokeProgressTRef.current;
    const puckPt = sampleArcTableAt(activeArcTable, currentT).point;
    const distToPuck = distance(pt, puckPt);

    if (effectiveStage === 'track') {
      // Grab the parked Arrow Puck (generous radius) OR touch slightly ahead on the active runway
      const nearStartProj = projectForwardOnArcTable(pt, activeArcTable, currentT, {
        maxLookAhead: 0.16,
        maxDistance: 0.18,
        backSlack: 0.06,
      });

      if (distToPuck <= 0.21 || nearStartProj.onTrack) {
        isDrawingRef.current = true;
        setIsDrawing(true);
        if (nearStartProj.advanced) {
          strokeProgressTRef.current = nearStartProj.nextT;
          setStrokeProgressT(nearStartProj.nextT);
          if (nearStartProj.nextT >= 0.96) {
            completeActiveStroke();
          }
        } else {
          audioService.playWoodTap(1);
        }
      } else {
        puckPulseAtRef.current = performance.now();
        audioService.playGentleNudge();
      }
      return;
    }

    // Stage 2: Corridor (Guided Freehand with Pause & Resume)
    const corridorProj = projectForwardOnArcTable(pt, activeArcTable, currentT, {
      maxLookAhead: 0.26,
      maxDistance: 0.2,
      backSlack: 0.08,
    });

    if (distToPuck <= 0.22 || corridorProj.onTrack) {
      isDrawingRef.current = true;
      liveStrokeRef.current = [pt];
      setIsDrawing(true);
      if (corridorProj.advanced) {
        strokeProgressTRef.current = corridorProj.nextT;
        setStrokeProgressT(corridorProj.nextT);
        if (corridorProj.nextT >= 0.95) {
          completeActiveStroke();
        }
      }
    } else {
      offTrackFeedbackAtRef.current = performance.now();
      puckPulseAtRef.current = performance.now();
      audioService.playGentleNudge();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !canvasRef.current) return;
    touchInteraction();

    const pt = normalizePoint(e.clientX, e.clientY, canvasRef.current.getBoundingClientRect());

    if (effectiveStage === 'freehand') {
      liveStrokeRef.current.push(pt);
      return;
    }

    if (completedAllRef.current || !activeArcTable || activeArcTable.isDot) return;

    const currentT = strokeProgressTRef.current;

    if (effectiveStage === 'track') {
      const proj = projectForwardOnArcTable(pt, activeArcTable, currentT, {
        maxLookAhead: 0.24,
        maxDistance: 0.23,
        backSlack: 0.05,
      });

      if (proj.onTrack && proj.advanced) {
        strokeProgressTRef.current = proj.nextT;
        setStrokeProgressT(proj.nextT);

        // Emit soft progress sparks + micro-tap every ~12.5% milestone
        const milestone = Math.floor(proj.nextT * 8);
        if (milestone > lastSparkMilestoneRef.current && milestone < 8) {
          lastSparkMilestoneRef.current = milestone;
          const sparkPt = sampleArcTableAt(activeArcTable, proj.nextT).point;
          spawnSparksAtPoint(sparkPt, 3, 0.065);
          audioService.playPuckTick(proj.nextT);
        }

        if (proj.nextT >= 0.96) {
          completeActiveStroke();
        }
      }
      return;
    }

    // Stage 2: Corridor Freehand
    liveStrokeRef.current.push(pt);
    const proj = projectForwardOnArcTable(pt, activeArcTable, currentT, {
      maxLookAhead: 0.24,
      maxDistance: 0.175,
      backSlack: 0.06,
    });

    if (proj.onTrack) {
      if (proj.advanced) {
        strokeProgressTRef.current = proj.nextT;
        setStrokeProgressT(proj.nextT);
        const milestone = Math.floor(proj.nextT * 6);
        if (milestone > lastSparkMilestoneRef.current && milestone < 6) {
          lastSparkMilestoneRef.current = milestone;
          const sparkPt = sampleArcTableAt(activeArcTable, proj.nextT).point;
          spawnSparksAtPoint(sparkPt, 2, 0.055);
        }
        if (proj.nextT >= 0.95) {
          completeActiveStroke();
        }
      }
    } else if (proj.distanceToTrack > 0.19) {
      const now = performance.now();
      offTrackFeedbackAtRef.current = now;
      if (now - lastOffTrackAudioAtRef.current > 680) {
        lastOffTrackAudioAtRef.current = now;
        audioService.playGentleNudge();
      }
    }
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    setIsDrawing(false);
    touchInteraction();

    if (effectiveStage === 'freehand') {
      if (liveStrokeRef.current.length > 0) {
        userStrokesRef.current = [...userStrokesRef.current, liveStrokeRef.current];
      }
      liveStrokeRef.current = [];
      return;
    }

    // Stage 2: preserve drawn ink segment so Pause & Resume never loses the child's work
    if (effectiveStage === 'corridor' && liveStrokeRef.current.length > 0) {
      corridorSegmentsRef.current = [...corridorSegmentsRef.current, liveStrokeRef.current];
      liveStrokeRef.current = [];
    }

    // Forgiving finish snap if the child lifted right near the end of the stroke
    if (!completedAllRef.current && activeArcTable && !activeArcTable.isDot) {
      const threshold = getStrokeFinishThreshold(activeArcTable);
      if (strokeProgressTRef.current >= threshold) {
        completeActiveStroke();
      }
    }
  };

  const currentIdx = traceableItems.findIndex((i) => i.id === currentItem?.id);
  const goOffset = (delta: number) => {
    if (traceableItems.length === 0) return;
    const nextIdx = (currentIdx + delta + traceableItems.length) % traceableItems.length;
    setSelectedItemId(traceableItems[nextIdx].id);
    audioService.playWoodTap(nextIdx % 6);
  };

  const handleSelectStage = (nextStage: TracingStage) => {
    if (nextStage === tracingStage) return;
    onChangeTracingStage(nextStage);
    audioService.playWoodTap(nextStage === 'track' ? 1 : nextStage === 'corridor' ? 3 : 5);
  };

  const handleJumpToWordFromLetter = (wordItem: LearningItem) => {
    if (currentItem) {
      setReturnLetterId(currentItem.id);
      setWordLetterFilter(currentItem.symbol);
    }
    setModuleFilter('word');
    setSelectedItemId(wordItem.id);
    audioService.playWoodTap(3);
  };

  const handleReturnToLetter = () => {
    const targetId = returnLetterId;
    setWordLetterFilter(null);
    setReturnLetterId(null);
    setModuleFilter('alphabet');
    if (targetId) {
      setSelectedItemId(targetId);
    }
    audioService.playWoodTap(1);
  };

  if (!currentItem) {
    return (
      <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-2xl p-10 text-center space-y-3">
        <p className="font-display text-xl font-semibold text-[var(--text-primary)]">
          No items found for this filter
        </p>
        <p className="text-sm text-[var(--text-secondary)]">
          Switch language or module above, or author new items in the Parent Area.
        </p>
        {wordLetterFilter && (
          <button
            type="button"
            onClick={() => {
              setWordLetterFilter(null);
              setReturnLetterId(null);
            }}
            className="wood-block min-h-[44px] px-4 rounded-xl text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            Show all words
          </button>
        )}
      </div>
    );
  }

  const isUrdu = currentItem.language === 'ur';
  const stripIsRtl = languageMode === 'ur' || (languageMode === 'bilingual' && isUrdu);
  const placeDockOnLeft = isUrdu ? handedness === 'right' : handedness === 'left';
  const isPausedMidStroke =
    effectiveStage !== 'freehand' &&
    !completedAll &&
    !isDrawing &&
    strokeProgressT > 0.03 &&
    strokeProgressT < 0.96;

  const activeStepHint = completedAll
    ? isUrdu
      ? 'تمام لکیریں مکمل ہو گئیں!'
      : 'Every stroke traced in order.'
    : isPausedMidStroke
    ? isUrdu
      ? 'تیر کو وہیں سے آگے بڑھائیں'
      : 'Paused — drag the arrow from right where you stopped'
    : activeStroke?.directionHint ||
      (activeStroke?.isDot
        ? isUrdu
          ? 'نقطے پر چھوئیں'
          : 'Tap the glowing dot cleanly'
        : effectiveStage === 'track'
        ? isUrdu
          ? 'تیر کو پٹری کے ساتھ آگے لے جائیں'
          : 'Drag the arrow puck along the letter track'
        : isUrdu
        ? 'رہنما پٹری کے اندر لکیر بنائیں'
        : 'Draw gently inside the letter corridor');

  const nextStageOption: { id: TracingStage; label: string } | null =
    tracingStage === 'track'
      ? { id: 'corridor', label: isUrdu ? 'مرحلہ ۲: رہنما' : 'Try Corridor' }
      : tracingStage === 'corridor'
      ? { id: 'freehand', label: isUrdu ? 'مرحلہ ۳: آزاد' : 'Try Freehand' }
      : null;

  const PrevIcon = isUrdu ? ChevronRight : ChevronLeft;
  const NextIcon = isUrdu ? ChevronLeft : ChevronRight;
  const BackArrowIcon = isUrdu ? ArrowRight : ArrowLeft;

  const bottomWordLabel = primaryWordItem
    ? primaryWordItem.language === 'ur'
      ? primaryWordItem.moduleType === 'alphabet'
        ? primaryWordItem.label
        : primaryWordItem.symbol
      : primaryWordItem.label
    : currentItem.label;

  const bottomWordGloss =
    primaryWordItem?.bilingualGloss && primaryWordItem.bilingualGloss !== bottomWordLabel
      ? primaryWordItem.bilingualGloss
      : undefined;

  const bottomWordAudioBar = (
    <div dir={isUrdu ? 'rtl' : 'ltr'} className="flex items-center justify-center pt-1">
      <button
        type="button"
        onClick={handlePlayBottomWordAudio}
        aria-label={`Hear pronunciation for ${bottomWordLabel}`}
        className={`w-full ${
          canvasAspect === 'wide' ? 'max-w-[660px]' : 'max-w-[540px]'
        } min-h-[54px] px-4 py-2 rounded-2xl border transition-all duration-150 flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-guide)] ${
          isSpeakingWord
            ? 'bg-[var(--surface-tray)] border-[var(--accent-primary)] shadow-xs'
            : 'bg-[var(--surface-wood)] hover:bg-[var(--surface-tray)] border-[var(--border-subtle)]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {primaryWordItem && (
            <div className="w-10 h-10 rounded-xl bg-[var(--surface-paper)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 overflow-hidden p-1">
              <MontessoriIllustration
                visualKey={primaryWordItem.visualKey}
                customImageDataUrl={primaryWordItem.customImageDataUrl}
                label={bottomWordLabel}
                className="w-full h-full"
                interactive={false}
                triggerNonce={wordCueNonce}
              />
            </div>
          )}
          <div className="flex items-baseline gap-2 min-w-0">
            <span
              className={
                isUrdu
                  ? 'font-urdu-tight text-xl font-bold text-[var(--text-primary)] truncate'
                  : 'font-display text-lg font-bold text-[var(--text-primary)] truncate'
              }
            >
              {bottomWordLabel}
            </span>
            {bottomWordGloss && (
              <span className="text-xs font-medium text-[var(--text-secondary)] truncate">
                · {bottomWordGloss}
              </span>
            )}
          </div>
        </div>

        <span
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 ${
            isSpeakingWord
              ? 'bg-[var(--accent-primary-btn)] text-white scale-105'
              : 'bg-[var(--surface-paper)] text-[var(--accent-primary)] border border-[var(--border-subtle)]'
          }`}
        >
          <Volume2 className="w-5 h-5" />
        </span>
      </button>
    </div>
  );

  const stageSwitcherControl = (
    <div
      role="tablist"
      aria-label="Tracing progression stage"
      className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl"
    >
      {STAGE_OPTIONS.map((opt) => {
        const active = tracingStage === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => handleSelectStage(opt.id)}
            className={`min-h-[44px] px-3 sm:px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              active
                ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {isUrdu ? opt.urLabel : opt.label}
          </button>
        );
      })}
    </div>
  );

  const nibWidthControl = (
    <div
      role="group"
      aria-label="Trace path stroke width"
      className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl"
    >
      {(
        [
          { id: 'thin', label: 'Thin', urLabel: 'باریک', barH: 'h-[2px]' },
          { id: 'medium', label: 'Med', urLabel: 'درمیانی', barH: 'h-[3.5px]' },
          { id: 'bold', label: 'Bold', urLabel: 'موٹا', barH: 'h-[5.5px]' },
        ] as const
      ).map((opt) => {
        const active = strokeWidthPreset === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => {
              onChangeStrokeWidthPreset(opt.id);
              audioService.playWoodTap(opt.id === 'thin' ? 0 : opt.id === 'medium' ? 2 : 4);
            }}
            className={`min-h-[44px] px-2.5 sm:px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              active
                ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span
              className={`w-3 ${opt.barH} rounded-full ${
                active ? 'bg-[var(--accent-primary)]' : 'bg-[var(--text-secondary)]/60'
              }`}
            />
            <span>{isUrdu ? opt.urLabel : opt.label}</span>
          </button>
        );
      })}
    </div>
  );

  // Adaptive cross-platform canvas framing:
  // Square (1:1) for single letters/numbers up to 760px; Wide (4:3 phone / 16:10 tablet & desktop) up to 960px for words
  const standardCanvasFrameClass =
    canvasAspect === 'wide'
      ? 'relative w-[min(100%,960px)] aspect-[4/3] sm:aspect-[16/10] max-h-[66vh] mx-auto rounded-2xl bg-[var(--canvas-paper)] border border-[var(--border-subtle)] overflow-hidden'
      : 'relative w-[min(100%,72vh,760px)] aspect-square mx-auto rounded-2xl bg-[var(--canvas-paper)] border border-[var(--border-subtle)] overflow-hidden';

  const toddlerCanvasFrameClass =
    canvasAspect === 'wide'
      ? 'relative w-[min(100%,880px)] aspect-[4/3] sm:aspect-[16/10] max-h-[64vh] mx-auto rounded-2xl bg-[var(--canvas-paper)] border border-[var(--border-subtle)] overflow-hidden'
      : 'relative w-[min(100%,68vh,700px)] aspect-square mx-auto rounded-2xl bg-[var(--canvas-paper)] border border-[var(--border-subtle)] overflow-hidden';

  const completionOverlay = (
    <AnimatePresence>
      {completedAll && effectiveStage !== 'freehand' && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-x-3 sm:inset-x-4 bottom-3 sm:bottom-4 bg-[var(--surface-overlay)] backdrop-blur-sm border border-[var(--accent-success)] rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm"
        >
          <div className="flex items-center gap-3 min-w-0">
            <CheckCircle2 className="w-7 h-7 text-[var(--accent-success)] shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">
                {isUrdu ? 'شاباش! مکمل ہو گیا' : 'Well done!'}
              </p>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                {currentItem.symbol} — {currentItem.label}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={resetCanvas}
              className="min-h-[44px] px-3.5 rounded-xl bg-[var(--surface-wood)] text-[var(--text-primary)] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isUrdu ? 'دوبارہ' : 'Trace Again'}
            </button>
            {nextStageOption && (
              <button
                type="button"
                onClick={() => handleSelectStage(nextStageOption.id)}
                className="min-h-[44px] px-3.5 rounded-xl bg-[var(--surface-paper)] border border-[var(--border-strong)] text-[var(--accent-guide)] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {nextStageOption.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => goOffset(1)}
              className="min-h-[44px] px-4 rounded-xl bg-[var(--accent-success-btn)] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>{isUrdu ? 'اگلا' : 'Next'}</span>
              <NextIcon className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const pickerGridContent = (onPicked?: () => void) => (
    <div className="space-y-3">
      {moduleFilter === 'word' && wordLetterFilter && (
        <div
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="flex items-center justify-between gap-2 bg-[var(--surface-wood)]/70 border border-[var(--border-subtle)] rounded-xl px-3 py-2"
        >
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {isUrdu ? `حرف ${wordLetterFilter} کے الفاظ` : `Words for ${wordLetterFilter}`}
          </span>
          <button
            type="button"
            onClick={() => {
              setWordLetterFilter(null);
              audioService.playWoodTap(1);
            }}
            className="text-xs font-semibold text-[var(--accent-guide)] hover:underline cursor-pointer"
          >
            {isUrdu ? 'تمام الفاظ دیکھیں' : 'Show all words'}
          </button>
        </div>
      )}

      <div
        dir={stripIsRtl ? 'rtl' : 'ltr'}
        className={`grid gap-2 ${
          moduleFilter === 'word' ? 'grid-cols-2' : 'grid-cols-4'
        }`}
      >
        {traceableItems.map((item) => {
          const active = item.id === currentItem.id;
          const urdu = item.language === 'ur';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedItemId(item.id);
                audioService.playWoodTap(item.sortOrder % 7);
                onPicked?.();
              }}
              className={`rounded-xl px-2 py-2.5 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                moduleFilter === 'word' ? 'min-h-[68px]' : 'min-h-[60px]'
              } ${
                active
                  ? 'bg-[var(--accent-guide-btn)] text-white shadow-[0_2px_0_var(--accent-guide-shadow)]'
                  : 'bg-[var(--surface-paper)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent-guide)]'
              }`}
            >
              <span
                className={
                  urdu
                    ? moduleFilter === 'word'
                      ? 'font-urdu text-2xl leading-[1.7]'
                      : 'font-urdu text-3xl leading-[1.7]'
                    : moduleFilter === 'word'
                    ? 'font-display text-sm font-bold tracking-wide'
                    : 'font-display text-xl font-bold'
                }
              >
                {item.symbol}
              </span>
              {moduleFilter === 'word' && item.bilingualGloss && (
                <span
                  className={`text-[11px] truncate w-full ${
                    active ? 'text-white/85' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {item.bilingualGloss}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const guidePanelContent = (onCloseAfterAction?: () => void) => (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            {isUrdu ? 'رہنمائی اور لکیریں' : 'Tracing Guide'}
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {STAGE_OPTIONS.find((s) => s.id === effectiveStage)?.hint}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            audioService.playTracingPrompt(currentItem, pairedWordsForCurrentLetter[0])
          }
          className="min-h-[44px] px-3.5 rounded-xl bg-[var(--surface-wood)] hover:bg-[var(--surface-tray)] text-[var(--text-primary)] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />
          <span>{isUrdu ? 'سنیں' : 'Prompt'}</span>
        </button>
      </div>

      {/* Prominent Active Stroke Callout */}
      {effectiveStage !== 'freehand' && orderedStrokes.length > 0 && (
        <div
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="bg-[var(--surface-wood)]/75 rounded-xl p-4 flex items-start gap-3"
        >
          <span className="w-8 h-8 rounded-full bg-[var(--accent-primary-btn)] text-white text-sm font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
            {completedAll ? '✓' : activeStrokeIdx + 1}
          </span>
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                {completedAll
                  ? 'Completed'
                  : `Step ${activeStrokeIdx + 1} of ${orderedStrokes.length}`}
              </p>
              {isPausedMidStroke && (
                <span className="text-xs font-mono font-semibold text-[var(--accent-guide)] tabular-nums">
                  {Math.round(strokeProgressT * 100)}% saved
                </span>
              )}
            </div>
            <p
              className={
                isUrdu
                  ? 'font-urdu-tight text-base font-medium text-[var(--text-primary)] leading-relaxed'
                  : 'text-sm font-semibold text-[var(--text-primary)]'
              }
            >
              {activeStepHint}
            </p>
          </div>
        </div>
      )}

      {/* Primary Canvas Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            startDemo();
            onCloseAfterAction?.();
          }}
          disabled={orderedStrokes.length === 0 || isDemoPlaying}
          className="wood-block wood-block-primary min-h-[48px] px-4 py-2 rounded-xl text-white font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{isDemoPlaying ? 'Playing...' : 'Watch Demo'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            resetCanvas();
            onCloseAfterAction?.();
          }}
          className="wood-block min-h-[48px] px-4 py-2 rounded-xl text-[var(--text-primary)] font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          {effectiveStage === 'freehand' ? (
            <Eraser className="w-4 h-4" />
          ) : (
            <RotateCcw className="w-4 h-4" />
          )}
          <span>Clear</span>
        </button>
      </div>

      {/* Ordered Stroke Step List */}
      {effectiveStage !== 'freehand' && orderedStrokes.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">Stroke Order</p>
          <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
            {orderedStrokes.map((s, idx) => {
              const done = completedAll || idx < activeStrokeIdx;
              const current = !completedAll && idx === activeStrokeIdx;
              return (
                <div
                  key={s.id}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs transition-colors ${
                    current
                      ? 'bg-[var(--surface-wood)] text-[var(--text-primary)] font-semibold'
                      : done
                      ? 'text-[var(--accent-success)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full font-mono tabular-nums font-bold text-xs flex items-center justify-center shrink-0 ${
                        current
                          ? 'bg-[var(--accent-primary-btn)] text-white'
                          : done
                          ? 'bg-[var(--accent-success)]/15 text-[var(--accent-success)]'
                          : 'bg-[var(--surface-wood)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span
                      className={
                        isUrdu ? 'font-urdu-tight text-sm leading-relaxed' : 'leading-snug'
                      }
                    >
                      {s.directionHint || (s.isDot ? 'Nuqta / Dot tap' : `Stroke ${idx + 1}`)}
                    </span>
                  </div>
                  <span className="shrink-0">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--accent-success)]" />
                    ) : current ? (
                      <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" />
                    ) : null}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* RTL-Mirrored Prev / Next Navigation */}
      <div
        dir={isUrdu ? 'rtl' : 'ltr'}
        className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]"
      >
        <button
          type="button"
          onClick={() => goOffset(-1)}
          className="wood-block min-h-[48px] px-4 rounded-xl text-sm font-semibold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <PrevIcon className="w-4 h-4" />
          <span>{isUrdu ? 'پچھلا' : 'Previous'}</span>
        </button>
        <button
          type="button"
          onClick={() => goOffset(1)}
          className="wood-block min-h-[48px] px-4 rounded-xl text-sm font-semibold text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>{isUrdu ? 'اگلا' : 'Next'}</span>
          <NextIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  // Floating Edge-Snapped Retractable Overlay Drawer (>= 600px, never resizes the canvas)
  const DrawerEdgeIcon = placeDockOnLeft ? PanelLeft : PanelRight;
  const floatingSideDrawerOverlay = (
    <>
      {/* Snap-to-Edge Pull Tab pinned to left or right viewport edge */}
      {!isDrawerOpen && (
        <button
          type="button"
          onClick={() => {
            setIsDrawerOpen(true);
            audioService.playWoodTap(1);
          }}
          aria-label={isUrdu ? 'رہنمائی اور الفاظ کھولیں' : 'Open Guide and Letter Picker'}
          className={`hidden min-[600px]:flex fixed top-1/2 -translate-y-1/2 z-40 flex-col items-center justify-center gap-1.5 min-h-[76px] px-2.5 py-3 bg-[var(--surface-paper)] hover:bg-[var(--surface-wood)] border border-[var(--border-strong)] shadow-lg text-[var(--text-primary)] cursor-pointer transition-colors ${
            placeDockOnLeft
              ? 'left-0 rounded-r-2xl border-l-0'
              : 'right-0 rounded-l-2xl border-r-0'
          }`}
        >
          <DrawerEdgeIcon className="w-4 h-4 text-[var(--accent-primary)]" />
          <span className="text-[11px] font-bold tracking-tight">
            {isUrdu ? 'رہنما' : 'Guide'}
          </span>
          {effectiveStage !== 'freehand' && orderedStrokes.length > 0 && (
            <span className="text-[10px] font-mono font-bold text-[var(--accent-guide)] tabular-nums">
              {completedAll
                ? `${orderedStrokes.length}/${orderedStrokes.length}`
                : `${activeStrokeIdx + 1}/${orderedStrokes.length}`}
            </span>
          )}
        </button>
      )}

      {/* Floating Retractable Overlay Panel */}
      <AnimatePresence>
        {isDrawerOpen && (
          <motion.div
            key="child-drawer-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setIsDrawerOpen(false)}
            className="hidden min-[600px]:block fixed inset-0 z-50 bg-[var(--surface-scrim)] backdrop-blur-[2px]"
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Tracing guide and item picker"
              initial={{ x: placeDockOnLeft ? -390 : 390 }}
              animate={{ x: 0 }}
              exit={{ x: placeDockOnLeft ? -390 : 390 }}
              transition={{ duration: 0.19, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={`fixed top-0 bottom-0 w-[350px] sm:w-[388px] max-w-[90vw] bg-[var(--surface-paper)] border-[var(--border-subtle)] shadow-2xl flex flex-col ${
                placeDockOnLeft ? 'left-0 border-r rounded-r-3xl' : 'right-0 border-l rounded-l-3xl'
              }`}
            >
              {/* Drawer Header */}
              <div className="px-5 pt-5 pb-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <DrawerEdgeIcon className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)] truncate">
                    {isUrdu ? 'رہنمائی اور انتخاب' : 'Guide & Picker'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-wood)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Tab Switcher */}
              <div className="px-5 pt-3">
                <div className="grid grid-cols-2 p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
                  <button
                    type="button"
                    onClick={() => setTabletDockTab('guide')}
                    className={`min-h-[42px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      tabletDockTab === 'guide'
                        ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Guide &amp; Strokes
                  </button>
                  <button
                    type="button"
                    onClick={() => setTabletDockTab('picker')}
                    className={`min-h-[42px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      tabletDockTab === 'picker'
                        ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {moduleFilter === 'word' ? 'Word Grid' : 'Qaida Grid'}
                  </button>
                </div>
              </div>

              {/* Scrollable Drawer Body */}
              <div className="flex-1 overflow-y-auto p-5">
                {tabletDockTab === 'picker'
                  ? pickerGridContent(() => setIsDrawerOpen(false))
                  : guidePanelContent(() => setIsDrawerOpen(false))}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );

  // =========================================================================
  // TEMPLATE 3: TODDLER FOCUS (Single giant magnetic puck canvas + 4 big keys)
  // =========================================================================
  if (kidTemplate === 'toddler') {
    return (
      <div className="space-y-4 max-w-4xl mx-auto pb-4">
        {/* Simple Oversized Letters / Words / Numbers Switch + Nib Width */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <div className="inline-flex items-center p-1.5 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-2xl">
            {(
              [
                { id: 'alphabet', label: isUrdu ? 'حروف' : 'Letters' },
                { id: 'word', label: isUrdu ? 'الفاظ' : 'Words' },
                { id: 'counting', label: isUrdu ? 'گنتی' : 'Numbers' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setWordLetterFilter(null);
                  setReturnLetterId(null);
                  setModuleFilter(tab.id);
                  audioService.playWoodTap(0);
                }}
                className={`min-h-[48px] px-5 rounded-xl text-sm sm:text-base font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  moduleFilter === tab.id
                    ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-sm border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {nibWidthControl}
        </div>

        {/* Centered Oversized Tracing Sheet + Bottom Word Audio Bar */}
        <div className="paper-sheet rounded-3xl p-4 sm:p-6 space-y-3">
          <div className={toddlerCanvasFrameClass}>
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-full touch-none cursor-crosshair block"
            />
            {completionOverlay}
          </div>
          {bottomWordAudioBar}
        </div>

        {/* Oversized 4-Button Toddler Action Deck */}
        <div dir={isUrdu ? 'rtl' : 'ltr'} className="grid grid-cols-4 gap-2.5 sm:gap-3 max-w-2xl mx-auto">
          <button
            type="button"
            onClick={() => goOffset(-1)}
            aria-label="Previous"
            className="wood-block min-h-[60px] px-3 rounded-2xl text-[var(--text-primary)] font-bold text-sm sm:text-base inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer"
          >
            <PrevIcon className="w-5 h-5" />
            <span>{isUrdu ? 'پچھلا' : 'Back'}</span>
          </button>

          <button
            type="button"
            onClick={() => audioService.playTracingPrompt(currentItem, pairedWordsForCurrentLetter[0])}
            className="wood-block wood-block-primary min-h-[60px] px-3 rounded-2xl text-white font-bold text-sm sm:text-base inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
            <span>{isUrdu ? 'سنیں' : 'Hear'}</span>
          </button>

          <button
            type="button"
            onClick={resetCanvas}
            className="wood-block min-h-[60px] px-3 rounded-2xl text-[var(--text-primary)] font-bold text-sm sm:text-base inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            <span>{isUrdu ? 'صاف' : 'Clear'}</span>
          </button>

          <button
            type="button"
            onClick={() => goOffset(1)}
            aria-label="Next"
            className="wood-block min-h-[60px] px-3 rounded-2xl text-[var(--text-primary)] font-bold text-sm sm:text-base inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer"
          >
            <span>{isUrdu ? 'اگلا' : 'Next'}</span>
            <NextIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // TEMPLATE 2: STORYBOOK SKETCHBOOK PAGE (Expanded centered spread + edge drawer)
  // =========================================================================
  if (kidTemplate === 'storybook' && !isFocusMode) {
    return (
      <div className="space-y-4 max-w-5xl mx-auto pb-6">
        {/* Clean Module + 3-Stage + Nib Width Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
            {(
              [
                { id: 'alphabet', label: isUrdu ? 'حروف' : 'Letters' },
                { id: 'word', label: isUrdu ? 'الفاظ' : 'Words' },
                { id: 'counting', label: isUrdu ? 'گنتی' : 'Numbers' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setWordLetterFilter(null);
                  setReturnLetterId(null);
                  setModuleFilter(tab.id);
                  audioService.playWoodTap(0);
                }}
                className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  moduleFilter === tab.id
                    ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-sm border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {stageSwitcherControl}
            {nibWidthControl}
          </div>
        </div>

        {/* Storybook Centered Sketchbook Sheet */}
        <div className="paper-sheet rounded-3xl p-4 sm:p-6 space-y-4">
          <div
            dir={isUrdu ? 'rtl' : 'ltr'}
            className="flex items-center justify-between gap-3 pb-2 border-b border-[var(--border-subtle)]"
          >
            <div className="flex items-baseline gap-3 min-w-0">
              <span
                className={
                  isUrdu
                    ? 'font-urdu-tight text-3xl font-bold text-[var(--text-primary)]'
                    : 'font-display text-3xl font-bold text-[var(--text-primary)]'
                }
              >
                {currentItem.symbol}
              </span>
              <span className="text-base font-semibold text-[var(--text-secondary)] truncate">
                {currentItem.label}
              </span>
            </div>

            {effectiveStage !== 'freehand' && orderedStrokes.length > 0 && (
              <span className="text-xs font-mono font-semibold text-[var(--text-secondary)] tabular-nums shrink-0">
                {completedAll
                  ? `${orderedStrokes.length}/${orderedStrokes.length}`
                  : `${activeStrokeIdx + 1}/${orderedStrokes.length}`}
              </span>
            )}
          </div>

          <div className={standardCanvasFrameClass}>
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-full touch-none cursor-crosshair block"
            />
            {completionOverlay}
          </div>

          {bottomWordAudioBar}

          {/* Calm Page-Turn & Action Row */}
          <div dir={isUrdu ? 'rtl' : 'ltr'} className="grid grid-cols-4 gap-2.5 pt-2 max-w-2xl mx-auto">
            <button
              type="button"
              onClick={() => goOffset(-1)}
              className="wood-block min-h-[52px] px-3 rounded-2xl text-[var(--text-primary)] font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <PrevIcon className="w-5 h-5" />
              <span>{isUrdu ? 'پچھلا' : 'Back'}</span>
            </button>

            <button
              type="button"
              onClick={startDemo}
              disabled={orderedStrokes.length === 0 || isDemoPlaying}
              className="wood-block wood-block-primary min-h-[52px] px-3 rounded-2xl text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isDemoPlaying ? '...' : isUrdu ? 'نمونہ' : 'Demo'}</span>
            </button>

            <button
              type="button"
              onClick={resetCanvas}
              className="wood-block min-h-[52px] px-3 rounded-2xl text-[var(--text-primary)] font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {effectiveStage === 'freehand' ? (
                <Eraser className="w-4 h-4" />
              ) : (
                <RotateCcw className="w-4 h-4" />
              )}
              <span>{isUrdu ? 'صاف' : 'Clear'}</span>
            </button>

            <button
              type="button"
              onClick={() => goOffset(1)}
              className="wood-block min-h-[52px] px-3 rounded-2xl text-[var(--text-primary)] font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>{isUrdu ? 'اگلا' : 'Next'}</span>
              <NextIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quiet Quick-Switch Strip */}
        <div
          dir={stripIsRtl ? 'rtl' : 'ltr'}
          className="wood-tray rounded-2xl p-2 overflow-x-auto no-scrollbar"
        >
          <div className="flex items-center gap-2 min-w-max">
            {traceableItems.map((item) => {
              const active = item.id === currentItem.id;
              const urdu = item.language === 'ur';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedItemId(item.id);
                    audioService.playWoodTap(item.sortOrder % 7);
                  }}
                  className={`min-w-[48px] min-h-[48px] px-3 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-[var(--accent-guide-btn)] text-white shadow-[0_2px_0_var(--accent-guide-shadow)]'
                      : 'bg-[var(--surface-paper)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent-guide)]'
                  } ${
                    urdu
                      ? 'font-urdu-tight text-xl py-1'
                      : moduleFilter === 'word'
                      ? 'font-display text-sm tracking-wide'
                      : 'font-display text-lg'
                  }`}
                >
                  {item.symbol}
                </button>
              );
            })}
          </div>
        </div>

        {floatingSideDrawerOverlay}
      </div>
    );
  }

  // =========================================================================
  // ISOLATED FOCUS MODE (Minimal Chrome, Expanded Adaptive Canvas + Word Bar)
  // =========================================================================
  if (isFocusMode) {
    return (
      <div className="space-y-4 max-w-5xl mx-auto pb-4">
        {/* Minimal Top Header */}
        <div
          dir={isUrdu ? 'rtl' : 'ltr'}
          className="flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-2xl px-4 py-2.5"
        >
          <div className="flex items-baseline gap-3 min-w-0">
            <span
              className={
                isUrdu
                  ? 'font-urdu-tight text-3xl font-bold text-[var(--text-primary)]'
                  : 'font-display text-3xl font-bold text-[var(--text-primary)]'
              }
            >
              {currentItem.symbol}
            </span>
            <span className="text-sm text-[var(--text-secondary)] truncate">
              {currentItem.label}
              {currentItem.bilingualGloss ? ` · ${currentItem.bilingualGloss}` : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {stageSwitcherControl}
            {nibWidthControl}
            <button
              type="button"
              onClick={() => onToggleFocusMode(false)}
              className="min-h-[44px] px-3.5 rounded-xl bg-[var(--surface-wood)] hover:bg-[var(--surface-tray)] border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Minimize2 className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Exit Focus</span>
            </button>
          </div>
        </div>

        {/* Prominent Active Stroke Callout */}
        {effectiveStage !== 'freehand' && orderedStrokes.length > 0 && (
          <div
            dir={isUrdu ? 'rtl' : 'ltr'}
            className="bg-[var(--surface-wood)]/85 border border-[var(--border-subtle)] rounded-2xl px-4 py-3 flex items-center gap-3"
          >
            <span className="w-8 h-8 rounded-full bg-[var(--accent-primary-btn)] text-white text-sm font-bold flex items-center justify-center shrink-0 tabular-nums">
              {completedAll ? '✓' : activeStrokeIdx + 1}
            </span>
            <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)] flex-1">
              {activeStepHint}
            </p>
            <span className="text-xs font-mono font-medium text-[var(--text-secondary)] tabular-nums shrink-0">
              {completedAll
                ? `${orderedStrokes.length}/${orderedStrokes.length}`
                : `${activeStrokeIdx + 1}/${orderedStrokes.length}`}
            </span>
          </div>
        )}

        {/* Centered Oversized Tracing Sheet + Bottom Word Audio Bar */}
        <div className="paper-sheet rounded-3xl p-4 sm:p-6 space-y-3">
          <div className={standardCanvasFrameClass}>
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-full touch-none cursor-crosshair block"
            />
            {completionOverlay}
          </div>
          {bottomWordAudioBar}
        </div>

        {/* Oversized 5-Button Action Deck (RTL-mirrored in Urdu) */}
        <div dir={isUrdu ? 'rtl' : 'ltr'} className="grid grid-cols-5 gap-2 sm:gap-3 max-w-3xl mx-auto">
          <button
            type="button"
            onClick={() => goOffset(-1)}
            aria-label="Previous item"
            className="wood-block min-h-[54px] px-2 sm:px-4 rounded-2xl text-[var(--text-primary)] font-semibold text-xs sm:text-sm inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer"
          >
            <PrevIcon className="w-5 h-5" />
            <span>{isUrdu ? 'پچھلا' : 'Prev'}</span>
          </button>

          <button
            type="button"
            onClick={() => audioService.playTracingPrompt(currentItem, pairedWordsForCurrentLetter[0])}
            className="wood-block min-h-[54px] px-2 sm:px-4 rounded-2xl text-[var(--text-primary)] font-semibold text-xs sm:text-sm inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer"
          >
            <Volume2 className="w-5 h-5 text-[var(--accent-primary)]" />
            <span>{isUrdu ? 'سنیں' : 'Prompt'}</span>
          </button>

          <button
            type="button"
            onClick={startDemo}
            disabled={orderedStrokes.length === 0 || isDemoPlaying}
            className="wood-block wood-block-primary min-h-[54px] px-2 sm:px-4 rounded-2xl text-white font-semibold text-xs sm:text-sm inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{isDemoPlaying ? '...' : isUrdu ? 'نمونہ' : 'Demo'}</span>
          </button>

          <button
            type="button"
            onClick={resetCanvas}
            className="wood-block min-h-[54px] px-2 sm:px-4 rounded-2xl text-[var(--text-primary)] font-semibold text-xs sm:text-sm inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer"
          >
            {effectiveStage === 'freehand' ? (
              <Eraser className="w-5 h-5" />
            ) : (
              <RotateCcw className="w-5 h-5" />
            )}
            <span>{isUrdu ? 'صاف' : 'Clear'}</span>
          </button>

          <button
            type="button"
            onClick={() => goOffset(1)}
            aria-label="Next item"
            className="wood-block min-h-[54px] px-2 sm:px-4 rounded-2xl text-[var(--text-primary)] font-semibold text-xs sm:text-sm inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer"
          >
            <span>{isUrdu ? 'اگلا' : 'Next'}</span>
            <NextIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STANDARD RESPONSIVE STUDIO (Full-Width Adaptive Canvas + Floating Retractable Drawer)
  // =========================================================================
  return (
    <div className="space-y-4 pb-20 min-[600px]:pb-4">
      {/* Top Filter, 3-Stage Switcher, Nib Width, Focus & Handedness Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
          {(
            [
              { id: 'alphabet', label: 'Letters' },
              { id: 'word', label: 'Words' },
              { id: 'counting', label: 'Numbers' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setWordLetterFilter(null);
                setReturnLetterId(null);
                setModuleFilter(tab.id);
                audioService.playWoodTap(0);
              }}
              className={`min-h-[44px] px-3.5 sm:px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                moduleFilter === tab.id
                  ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-sm border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {stageSwitcherControl}
          {nibWidthControl}

          <button
            type="button"
            onClick={() => {
              onToggleFocusMode(true);
              audioService.playWoodTap(2);
            }}
            className="min-h-[44px] px-3.5 rounded-xl bg-[var(--surface-wood)] border border-[var(--border-subtle)] hover:bg-[var(--surface-tray)] text-xs sm:text-sm font-semibold text-[var(--accent-primary)] whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Focus</span>
          </button>

          {/* Tablet/Desktop Handedness Flip (moves snap-to-edge drawer side) */}
          <button
            type="button"
            onClick={() => {
              onChangeHandedness(handedness === 'right' ? 'left' : 'right');
              audioService.playWoodTap(1);
            }}
            title="Switch retractable guide edge for comfortable palm resting"
            className="hidden min-[600px]:inline-flex min-h-[44px] px-3 rounded-xl bg-[var(--surface-wood)] border border-[var(--border-subtle)] hover:bg-[var(--surface-tray)] text-xs font-semibold text-[var(--text-primary)] items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Hand className="w-4 h-4 text-[var(--accent-guide)]" />
            <span>{handedness === 'right' ? 'Right' : 'Left'}</span>
          </button>
        </div>
      </div>

      {/* Compact Quick-Switch Strip Directly Above the Canvas */}
      <div className="space-y-2.5">
        <div
          dir={stripIsRtl ? 'rtl' : 'ltr'}
          className="wood-tray rounded-2xl p-2 flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 600) {
                setMobileSheetTab('picker');
                setShowMobilePickerSheet(true);
              } else {
                setTabletDockTab('picker');
                setIsDrawerOpen(true);
              }
              audioService.playWoodTap(1);
            }}
            className="min-h-[46px] px-3 rounded-xl bg-[var(--surface-wood)] hover:bg-[var(--surface-tray)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>{moduleFilter === 'word' ? 'All Words' : 'All'}</span>
          </button>

          <div className="flex-1 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-2 min-w-max">
              {traceableItems.map((item) => {
                const active = item.id === currentItem.id;
                const urdu = item.language === 'ur';
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      stripItemRefs.current[item.id] = el;
                    }}
                    type="button"
                    onClick={() => {
                      setSelectedItemId(item.id);
                      audioService.playWoodTap(item.sortOrder % 7);
                    }}
                    className={`min-w-[46px] min-h-[46px] px-3 rounded-xl font-bold transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-[var(--accent-guide-btn)] text-white shadow-[0_2px_0_var(--accent-guide-shadow)]'
                        : 'bg-[var(--surface-paper)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent-guide)]'
                    } ${
                      urdu
                        ? 'font-urdu-tight text-xl py-1'
                        : moduleFilter === 'word'
                        ? 'font-display text-sm tracking-wide'
                        : 'font-display text-lg'
                    }`}
                  >
                    {item.symbol}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Paired Alphabet -> Words Sub-Selector OR Return-to-Letter Banner */}
        {moduleFilter === 'alphabet' && pairedWordsForCurrentLetter.length > 0 && (
          <div dir={isUrdu ? 'rtl' : 'ltr'} className="flex flex-wrap items-center gap-2 px-1">
            <span className="text-xs font-semibold text-[var(--text-secondary)] shrink-0">
              {isUrdu ? `${currentItem.symbol} سے الفاظ:` : `Words with ${currentItem.symbol}:`}
            </span>
            {pairedWordsForCurrentLetter.map((word) => (
              <button
                key={word.id}
                type="button"
                onClick={() => handleJumpToWordFromLetter(word)}
                className="min-h-[40px] px-3.5 rounded-xl bg-[var(--surface-paper)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-sm font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <span
                  className={
                    word.language === 'ur'
                      ? 'font-urdu-tight text-lg text-[var(--accent-primary)]'
                      : 'font-display font-bold text-[var(--accent-primary)]'
                  }
                >
                  {word.symbol}
                </span>
                {word.bilingualGloss && (
                  <span className="text-xs text-[var(--text-secondary)]">
                    · {word.bilingualGloss}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {moduleFilter === 'word' && (returnLetterId || wordLetterFilter) && (
          <div dir={isUrdu ? 'rtl' : 'ltr'} className="flex flex-wrap items-center gap-2.5 px-1">
            {returnLetterId && (
              <button
                type="button"
                onClick={handleReturnToLetter}
                className="min-h-[40px] px-3.5 rounded-xl bg-[var(--surface-wood)] border border-[var(--border-subtle)] hover:bg-[var(--surface-tray)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BackArrowIcon className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>
                  {isUrdu
                    ? `حرف ${wordLetterFilter ?? ''} پر واپس جائیں`
                    : `Back to letter ${wordLetterFilter ?? ''}`}
                </span>
              </button>
            )}
            {wordLetterFilter && (
              <button
                type="button"
                onClick={() => {
                  setWordLetterFilter(null);
                  setReturnLetterId(null);
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-[var(--surface-paper)] border border-[var(--border-subtle)] hover:border-[var(--accent-guide)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {isUrdu ? 'تمام الفاظ دکھائیں' : 'Show all words'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Full-Width Centered Tracing Stage (Canvas NEVER resized by side panels) */}
      <div className="w-full max-w-5xl mx-auto">
        <div className="paper-sheet rounded-3xl p-4 sm:p-6 space-y-3.5">
          {/* Header Row: Symbol + Label + Inline Step Status + Drawer Trigger */}
          <div
            dir={isUrdu ? 'rtl' : 'ltr'}
            className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-[var(--border-subtle)]"
          >
            <div className="flex items-baseline gap-2.5 min-w-0">
              <span
                className={
                  isUrdu
                    ? 'font-urdu-tight text-2xl sm:text-3xl font-bold text-[var(--text-primary)]'
                    : 'font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]'
                }
              >
                {currentItem.symbol}
              </span>
              <span className="text-sm text-[var(--text-secondary)] truncate">
                {currentItem.label}
                {currentItem.bilingualGloss ? ` · ${currentItem.bilingualGloss}` : ''}
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-xs font-mono font-medium text-[var(--text-secondary)] tabular-nums">
                {effectiveStage === 'freehand'
                  ? 'Stage 3 · Freehand'
                  : completedAll
                  ? `All ${orderedStrokes.length} complete`
                  : `Stroke ${activeStrokeIdx + 1}/${orderedStrokes.length}${
                      isPausedMidStroke ? ` · ${Math.round(strokeProgressT * 100)}%` : ''
                    }`}
              </span>

              <button
                type="button"
                onClick={() => {
                  if (window.innerWidth < 600) {
                    setMobileSheetTab('guide');
                    setShowMobilePickerSheet(true);
                  } else {
                    setTabletDockTab('guide');
                    setIsDrawerOpen(true);
                  }
                  audioService.playWoodTap(1);
                }}
                className="min-h-[40px] px-3 rounded-xl bg-[var(--surface-wood)] hover:bg-[var(--surface-tray)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <DrawerEdgeIcon className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>{isUrdu ? 'رہنما' : 'Guide'}</span>
              </button>
            </div>
          </div>

          {/* Slim Active Stroke Hint Bar Above Canvas */}
          {effectiveStage !== 'freehand' && orderedStrokes.length > 0 && (
            <div
              dir={isUrdu ? 'rtl' : 'ltr'}
              className="bg-[var(--surface-wood)]/70 rounded-xl px-3.5 py-2 flex items-center gap-3"
            >
              <span className="w-7 h-7 rounded-full bg-[var(--accent-primary-btn)] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                {completedAll ? '✓' : activeStrokeIdx + 1}
              </span>
              <p
                className={
                  isUrdu
                    ? 'font-urdu-tight text-sm sm:text-base font-medium text-[var(--text-primary)] flex-1 leading-relaxed'
                    : 'text-xs sm:text-sm font-semibold text-[var(--text-primary)] flex-1 leading-snug'
                }
              >
                {activeStepHint}
              </p>
            </div>
          )}

          {/* Expanded Adaptive Canvas (Square 1:1 for letters/numbers, Wide 16:10 for words) */}
          <div className={standardCanvasFrameClass}>
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-full touch-none cursor-crosshair block"
            />
            {completionOverlay}
          </div>

          {/* Interactive Bottom Word Audio Bar */}
          {bottomWordAudioBar}

          {/* Tablet/Desktop Compact Quick Action Bar Directly Below Canvas */}
          <div
            dir={isUrdu ? 'rtl' : 'ltr'}
            className="hidden min-[600px]:grid grid-cols-5 gap-2.5 pt-1 max-w-3xl mx-auto"
          >
            <button
              type="button"
              onClick={() => goOffset(-1)}
              className="wood-block min-h-[48px] px-3 rounded-xl text-[var(--text-primary)] font-semibold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <PrevIcon className="w-4 h-4" />
              <span>{isUrdu ? 'پچھلا' : 'Prev'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                audioService.playTracingPrompt(currentItem, pairedWordsForCurrentLetter[0])
              }
              className="wood-block min-h-[48px] px-3 rounded-xl text-[var(--text-primary)] font-semibold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>{isUrdu ? 'سنیں' : 'Prompt'}</span>
            </button>

            <button
              type="button"
              onClick={startDemo}
              disabled={orderedStrokes.length === 0 || isDemoPlaying}
              className="wood-block wood-block-primary min-h-[48px] px-3 rounded-xl text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isDemoPlaying ? '...' : isUrdu ? 'نمونہ' : 'Demo'}</span>
            </button>

            <button
              type="button"
              onClick={resetCanvas}
              className="wood-block min-h-[48px] px-3 rounded-xl text-[var(--text-primary)] font-semibold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {effectiveStage === 'freehand' ? (
                <Eraser className="w-4 h-4" />
              ) : (
                <RotateCcw className="w-4 h-4" />
              )}
              <span>{isUrdu ? 'صاف' : 'Clear'}</span>
            </button>

            <button
              type="button"
              onClick={() => goOffset(1)}
              className="wood-block min-h-[48px] px-3 rounded-xl text-[var(--text-primary)] font-semibold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <span>{isUrdu ? 'اگلا' : 'Next'}</span>
              <NextIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Floating Edge-Snapped Retractable Overlay Drawer (>= 600px) */}
      {floatingSideDrawerOverlay}

      {/* Phone-Only Thumb-Friendly Fixed Bottom Action Bar (< 600px) */}
      <div
        dir={isUrdu ? 'rtl' : 'ltr'}
        className="min-[600px]:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--surface-overlay)] backdrop-blur-md border-t border-[var(--border-subtle)] px-2.5 py-2 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]"
      >
        <div className="grid grid-cols-5 gap-1.5 max-w-lg mx-auto">
          <button
            type="button"
            onClick={() => goOffset(-1)}
            aria-label="Previous"
            className="wood-block min-h-[52px] rounded-xl text-[11px] font-semibold text-[var(--text-primary)] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          >
            <PrevIcon className="w-4 h-4" />
            <span>{isUrdu ? 'پچھلا' : 'Prev'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              audioService.playTracingPrompt(currentItem, pairedWordsForCurrentLetter[0])
            }
            className="wood-block min-h-[52px] rounded-xl text-[11px] font-semibold text-[var(--text-primary)] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>{isUrdu ? 'سنیں' : 'Prompt'}</span>
          </button>

          <button
            type="button"
            onClick={startDemo}
            disabled={orderedStrokes.length === 0 || isDemoPlaying}
            className="wood-block wood-block-primary min-h-[52px] rounded-xl text-[11px] font-semibold text-white flex flex-col items-center justify-center gap-0.5 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{isDemoPlaying ? '...' : isUrdu ? 'نمونہ' : 'Demo'}</span>
          </button>

          <button
            type="button"
            onClick={resetCanvas}
            className="wood-block min-h-[52px] rounded-xl text-[11px] font-semibold text-[var(--text-primary)] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          >
            {effectiveStage === 'freehand' ? (
              <Eraser className="w-4 h-4" />
            ) : (
              <RotateCcw className="w-4 h-4" />
            )}
            <span>{isUrdu ? 'صاف' : 'Clear'}</span>
          </button>

          <button
            type="button"
            onClick={() => goOffset(1)}
            aria-label="Next"
            className="wood-block min-h-[52px] rounded-xl text-[11px] font-semibold text-[var(--text-primary)] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          >
            <NextIcon className="w-4 h-4" />
            <span>{isUrdu ? 'اگلا' : 'Next'}</span>
          </button>
        </div>
      </div>

      {/* Phone-Only Retractable Bottom Sheet Modal (< 600px: Picker & Guide Tabs) */}
      <AnimatePresence>
        {showMobilePickerSheet && (
          <motion.div
            key="mobile-sheet-scrim"
            role="dialog"
            aria-modal="true"
            aria-label="Tracing guide and item picker"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-[var(--surface-scrim)] backdrop-blur-xs flex items-end justify-center min-[600px]:hidden"
            onClick={() => setShowMobilePickerSheet(false)}
          >
            <motion.div
              initial={{ y: 320 }}
              animate={{ y: 0 }}
              exit={{ y: 320 }}
              transition={{ duration: 0.19, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[82vh] bg-[var(--surface-paper)] border-t border-[var(--border-subtle)] rounded-t-3xl p-5 flex flex-col gap-4 shadow-2xl"
            >
              <div className="w-12 h-1.5 rounded-full bg-[var(--border-subtle)] mx-auto shrink-0" />
              <div className="flex items-center justify-between gap-3">
                <div className="grid grid-cols-2 p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl flex-1">
                  <button
                    type="button"
                    onClick={() => setMobileSheetTab('picker')}
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      mobileSheetTab === 'picker'
                        ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {moduleFilter === 'word'
                      ? 'Words'
                      : moduleFilter === 'counting'
                      ? 'Numbers'
                      : 'Qaida Picker'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileSheetTab('guide')}
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      mobileSheetTab === 'guide'
                        ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Guide &amp; Strokes
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowMobilePickerSheet(false)}
                  aria-label="Close sheet"
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-wood)] cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="overflow-y-auto pb-4">
                {mobileSheetTab === 'picker'
                  ? pickerGridContent(() => setShowMobilePickerSheet(false))
                  : guidePanelContent(() => setShowMobilePickerSheet(false))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
