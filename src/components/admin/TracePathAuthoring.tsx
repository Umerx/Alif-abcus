import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CircleDot,
  Download,
  Eye,
  EyeOff,
  PanelRight,
  PenTool,
  Play,
  RectangleHorizontal,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  CanvasAspectMode,
  LearningItem,
  NormalizedPoint,
  StrokeWidthPreset,
  TraceCurveMode,
  TracePath,
  TraceStroke,
} from '../../types/curriculum';
import {
  denormalizePoint,
  getStrokeVisualMetrics,
  normalizePoint,
  sampleStrokeAt,
  simplifyPolyline,
  smoothAndDensifyStrokePoints,
  tracePolylineOnCanvas,
} from '../../services/traceGeometry';
import { triggerTextDownload } from '../../services/driftExportService';
import {
  attachCanvasThemeSync,
  CanvasThemePalette,
  readCanvasThemePalette,
} from '../../services/canvasThemeSync';

interface Props {
  items: LearningItem[];
  traces: TracePath[];
  initialItemId?: string | null;
  onSaveTrace: (trace: TracePath) => Promise<void>;
}

const STROKE_COLORS = [
  '#C86D3B', // Cedar
  '#2F5D8C', // Slate Cobalt
  '#3E7B5E', // Sage
  '#8C5A2B', // Walnut
  '#6D4C7D', // Plum
  '#2B7A78', // Teal
];

const FONT_PRESETS = [
  { label: 'Outfit (English Display)', value: 'Outfit, sans-serif' },
  {
    label: 'Jameel Noori Nastaliq / Noto Nastaliq (Urdu)',
    value: "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif",
  },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", sans-serif' },
];

type CaptureDetailId = 'high' | 'balanced' | 'compact';

const CAPTURE_DETAIL_OPTIONS: Array<{
  id: CaptureDetailId;
  label: string;
  epsilon: number;
  hint: string;
}> = [
  { id: 'high', label: 'High', epsilon: 0.002, hint: '0.002 · Dense smooth curves' },
  { id: 'balanced', label: 'Balanced', epsilon: 0.0035, hint: '0.0035 · Everyday curves' },
  { id: 'compact', label: 'Compact', epsilon: 0.006, hint: '0.006 · Lighter JSON' },
];

export const TracePathAuthoring: React.FC<Props> = ({
  items,
  traces,
  initialItemId,
  onSaveTrace,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<string>(
    initialItemId || items[0]?.id || ''
  );
  const [tool, setTool] = useState<'stroke' | 'dot'>('stroke');
  const [guideText, setGuideText] = useState('');
  const [fontFamily, setFontFamily] = useState(FONT_PRESETS[0].value);
  const [guideScale, setGuideScale] = useState(1.0);
  const [canvasAspect, setCanvasAspect] = useState<CanvasAspectMode>('square');
  const [curveMode, setCurveMode] = useState<TraceCurveMode>('catmull-rom');
  const [captureDetail, setCaptureDetail] = useState<CaptureDetailId>('high');
  const [previewWidthPreset, setPreviewWidthPreset] = useState<StrokeWidthPreset>('medium');
  const [showVertices, setShowVertices] = useState(true);
  const [strokes, setStrokes] = useState<TraceStroke[]>([]);
  const [livePoints, setLivePoints] = useState<NormalizedPoint[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [showJson, setShowJson] = useState(false);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paletteRef = useRef<CanvasThemePalette | null>(null);
  const previewRef = useRef<{ active: boolean; strokeIdx: number; t: number }>({
    active: false,
    strokeIdx: 0,
    t: 0,
  });

  useEffect(() => {
    if (initialItemId) {
      setSelectedItemId(initialItemId);
    }
  }, [initialItemId]);

  // Escape key closes floating inspector drawer
  useEffect(() => {
    if (!isInspectorOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsInspectorOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isInspectorOpen]);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) ?? items[0],
    [items, selectedItemId]
  );

  const activeCaptureOption =
    CAPTURE_DETAIL_OPTIONS.find((opt) => opt.id === captureDetail) ?? CAPTURE_DETAIL_OPTIONS[0];

  const totalPointCount = useMemo(
    () => strokes.reduce((acc, s) => acc + s.points.length, 0),
    [strokes]
  );

  // Load existing trace path when switching items
  useEffect(() => {
    if (!selectedItem) return;
    const existing = traces.find((t) => t.learningItemId === selectedItem.id);
    const defaultAspect: CanvasAspectMode =
      selectedItem.moduleType === 'word' ? 'wide' : 'square';

    if (existing) {
      setGuideText(existing.guideText);
      setFontFamily(existing.fontFamily);
      setGuideScale(existing.guideScale);
      setCanvasAspect(existing.canvasAspect ?? defaultAspect);
      setCurveMode(existing.curveMode ?? 'catmull-rom');
      setStrokes([...existing.strokes].sort((a, b) => a.strokeIndex - b.strokeIndex));
    } else {
      setGuideText(selectedItem.symbol);
      setFontFamily(
        selectedItem.language === 'ur'
          ? "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif"
          : 'Outfit, sans-serif'
      );
      setGuideScale(1.0);
      setCanvasAspect(defaultAspect);
      setCurveMode('catmull-rom');
      setStrokes([]);
    }
    setLivePoints([]);
    setIsRecording(false);
    previewRef.current.active = false;
    setIsPreviewing(false);
    setSaveNotice(null);
  }, [selectedItem?.id, traces]);

  // Canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    paletteRef.current = readCanvasThemePalette(canvas);

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const palette = paletteRef.current ?? readCanvasThemePalette(canvas);

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(200, Math.round(rect.width));
      const height = Math.max(200, Math.round(rect.height));

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = palette.canvasPaper;
      ctx.fillRect(0, 0, width, height);

      // Normalized coordinate grid (0.1 increments)
      ctx.strokeStyle = palette.canvasGrid;
      ctx.lineWidth = 1;
      for (let i = 1; i < 10; i++) {
        const pos = (width * i) / 10;
        ctx.beginPath();
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, height);
        ctx.stroke();

        const posY = (height * i) / 10;
        ctx.beginPath();
        ctx.moveTo(0, posY);
        ctx.lineTo(width, posY);
        ctx.stroke();
      }

      // Baseline & capline emphasis
      ctx.save();
      ctx.strokeStyle = palette.guideStroke;
      ctx.globalAlpha = 0.28;
      [0.2, 0.5, 0.8].forEach((r, idx) => {
        ctx.beginPath();
        ctx.setLineDash(idx === 1 ? [6, 6] : []);
        ctx.moveTo(0, height * r);
        ctx.lineTo(width, height * r);
        ctx.stroke();
      });
      ctx.restore();

      // Background Guide Character / Word (aspect-safe for square & wide boards)
      const isUrdu = fontFamily.toLowerCase().includes('nastaliq');
      const shortest = Math.min(width, height);
      let baseSize = shortest * 0.58;
      if (isUrdu) {
        const widthFit =
          guideText.length >= 6
            ? width * 0.24
            : guideText.length >= 4
            ? width * 0.31
            : guideText.length > 1
            ? width * 0.4
            : shortest * 0.56;
        baseSize = Math.min(height * 0.6, widthFit);
      } else {
        const widthFit =
          guideText.length >= 8
            ? width * 0.14
            : guideText.length >= 6
            ? width * 0.18
            : guideText.length >= 4
            ? width * 0.24
            : guideText.length === 3
            ? width * 0.31
            : guideText.length === 2
            ? width * 0.44
            : shortest * 0.58;
        baseSize = Math.min(height * 0.62, widthFit);
      }
      const fontSize = Math.round(baseSize * guideScale * (isUrdu ? 0.88 : 1));

      ctx.save();
      ctx.fillStyle = `rgba(${palette.guideTextRgb}, 0.24)`;
      ctx.font = `${isUrdu ? '400' : '700'} ${fontSize}px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(guideText, width / 2, isUrdu ? height * 0.5 : height * 0.52);
      ctx.restore();

      const metrics = getStrokeVisualMetrics(width, height, previewWidthPreset);

      // Saved Strokes in Authoring Order
      strokes.forEach((stroke, idx) => {
        const color = STROKE_COLORS[idx % STROKE_COLORS.length];
        if (stroke.points.length === 0) return;

        if (stroke.isDot || stroke.points.length === 1) {
          const pt = denormalizePoint(stroke.points[0], width, height);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(12, metrics.dotRadius * 0.72), 0, Math.PI * 2);
          ctx.fillStyle = `${color}33`;
          ctx.fill();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.6;
          ctx.stroke();
        } else {
          // Subtle ghost preview of child runway width so author sees true proportions
          tracePolylineOnCanvas(ctx, stroke.points, width, height, curveMode);
          ctx.save();
          ctx.globalAlpha = 0.14;
          ctx.strokeStyle = color;
          ctx.lineWidth = metrics.runwayOuterWidth;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
          ctx.restore();

          // Crisp author centerline spline
          tracePolylineOnCanvas(ctx, stroke.points, width, height, curveMode);
          ctx.strokeStyle = color;
          ctx.lineWidth = metrics.authorStrokeWidth;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();

          // Optional Curve Vertex Overlay
          if (showVertices) {
            ctx.save();
            stroke.points.forEach((p, pIdx) => {
              if (pIdx === 0) return;
              const vp = denormalizePoint(p, width, height);
              ctx.beginPath();
              ctx.arc(vp.x, vp.y, metrics.vertexDotRadius, 0, Math.PI * 2);
              ctx.fillStyle = palette.surfacePaper;
              ctx.fill();
              ctx.strokeStyle = color;
              ctx.lineWidth = 1.6;
              ctx.stroke();
            });
            ctx.restore();
          }

          // Midpoint directional arrow evaluated along the active curve mode
          const mid = sampleStrokeAt(stroke, 0.55, curveMode);
          const mp = denormalizePoint(mid.point, width, height);
          ctx.save();
          ctx.translate(mp.x, mp.y);
          ctx.rotate(mid.angle);
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(-5, -5.5);
          ctx.lineTo(-5, 5.5);
          ctx.closePath();
          ctx.fillStyle = palette.surfacePaper;
          ctx.fill();
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();
        }

        // Start Number Badge
        const start = denormalizePoint(stroke.points[0], width, height);
        ctx.beginPath();
        ctx.arc(start.x, start.y, 12, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 11px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), start.x, start.y + 0.5);
      });

      // Live Recorded Stroke
      if (livePoints.length > 0) {
        ctx.beginPath();
        livePoints.forEach((p, i) => {
          const cp = denormalizePoint(p, width, height);
          if (i === 0) ctx.moveTo(cp.x, cp.y);
          else ctx.lineTo(cp.x, cp.y);
        });
        ctx.strokeStyle = palette.inkActive;
        ctx.lineWidth = Math.max(6, metrics.authorStrokeWidth * 1.15);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }

      // Preview Animation Cursor (follows smooth Catmull-Rom spline when enabled)
      if (previewRef.current.active && strokes.length > 0) {
        const pState = previewRef.current;
        const active = strokes[pState.strokeIdx];
        if (active) {
          pState.t += dt * (active.isDot ? 1.5 : 0.78);
          if (pState.t >= 1.1) {
            if (pState.strokeIdx + 1 < strokes.length) {
              pState.strokeIdx += 1;
              pState.t = 0;
            } else {
              pState.active = false;
              setIsPreviewing(false);
            }
          }
          const sample = sampleStrokeAt(active, Math.min(1, pState.t), curveMode);
          const pos = denormalizePoint(sample.point, width, height);
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, Math.max(12, metrics.puckRadius * 0.8), 0, Math.PI * 2);
          ctx.fillStyle = palette.traceStart;
          ctx.fill();
          ctx.strokeStyle = palette.surfacePaper;
          ctx.lineWidth = 2.8;
          ctx.stroke();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    const detachThemeSync = attachCanvasThemeSync(canvas, (nextPalette) => {
      paletteRef.current = nextPalette;
    });

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      detachThemeSync();
    };
  }, [
    guideText,
    fontFamily,
    guideScale,
    strokes,
    livePoints,
    curveMode,
    previewWidthPreset,
    showVertices,
    canvasAspect,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    previewRef.current.active = false;
    setIsPreviewing(false);
    setSaveNotice(null);

    const pt = normalizePoint(e.clientX, e.clientY, canvas.getBoundingClientRect());

    if (tool === 'dot') {
      const nextStroke: TraceStroke = {
        id: `stroke-${Date.now()}-${strokes.length}`,
        strokeIndex: strokes.length,
        points: [pt],
        directionHint: selectedItem?.language === 'ur' ? 'نقطہ (Tap dot)' : 'Tap dot',
        isDot: true,
      };
      setStrokes((prev) => [...prev, nextStroke]);
      return;
    }

    setIsRecording(true);
    setLivePoints([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isRecording || !canvasRef.current) return;
    const pt = normalizePoint(e.clientX, e.clientY, canvasRef.current.getBoundingClientRect());
    setLivePoints((prev) => [...prev, pt]);
  };

  const handlePointerUp = () => {
    if (!isRecording) return;
    setIsRecording(false);
    if (livePoints.length === 0) return;

    const simplified =
      livePoints.length > 2
        ? simplifyPolyline(livePoints, activeCaptureOption.epsilon)
        : livePoints;
    const isSingleDot = simplified.length === 1;
    const newStroke: TraceStroke = {
      id: `stroke-${Date.now()}-${strokes.length}`,
      strokeIndex: strokes.length,
      points: simplified,
      directionHint: isSingleDot ? 'Tap dot' : `Stroke ${strokes.length + 1}`,
      isDot: isSingleDot,
    };
    setStrokes((prev) => [...prev, newStroke]);
    setLivePoints([]);
  };

  const moveStroke = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= strokes.length) return;
    const next = [...strokes];
    [next[idx], next[target]] = [next[target], next[idx]];
    setStrokes(next.map((s, i) => ({ ...s, strokeIndex: i })));
  };

  const handleSmoothSingleStroke = (idx: number) => {
    setStrokes((prev) =>
      prev.map((s, i) => {
        if (i !== idx || s.isDot || s.points.length < 3) return s;
        return {
          ...s,
          points: smoothAndDensifyStrokePoints(s.points, 0.032, 48),
        };
      })
    );
    setSaveNotice(`Smoothed & densified curvature points for Stroke ${idx + 1}.`);
  };

  const handleSmoothAllStrokes = () => {
    if (strokes.length === 0) return;
    let totalPts = 0;
    const next = strokes.map((s) => {
      if (s.isDot || s.points.length < 3) {
        totalPts += s.points.length;
        return s;
      }
      const densified = smoothAndDensifyStrokePoints(s.points, 0.032, 48);
      totalPts += densified.length;
      return { ...s, points: densified };
    });
    setStrokes(next);
    setCurveMode('catmull-rom');
    setSaveNotice(`Smoothed all curved strokes (${totalPts} normalized curvature points ready).`);
  };

  const handleSave = async () => {
    if (!selectedItem) return;
    const existing = traces.find((t) => t.learningItemId === selectedItem.id);
    const tracePayload: TracePath = {
      id: existing?.id ?? `trace-${selectedItem.id}`,
      learningItemId: selectedItem.id,
      language: selectedItem.language,
      guideText: guideText.trim() || selectedItem.symbol,
      fontFamily,
      guideScale,
      canvasAspect,
      curveMode,
      strokes: strokes.map((s, idx) => ({ ...s, strokeIndex: idx })),
      updatedAt: new Date().toISOString(),
    };
    await onSaveTrace(tracePayload);
    setSaveNotice(
      `Saved ${tracePayload.strokes.length} ordered strokes (${totalPointCount} pts, ${canvasAspect}, ${curveMode}) for "${selectedItem.symbol}".`
    );
  };

  const buildCurrentTraceJson = (): string => {
    if (!selectedItem) return '{}';
    return JSON.stringify(
      {
        learningItemId: selectedItem.id,
        language: selectedItem.language,
        guideText,
        fontFamily,
        guideScale,
        canvasAspect,
        curveMode,
        strokes: strokes.map((s, i) => ({ ...s, strokeIndex: i })),
      },
      null,
      2
    );
  };

  const authoringCanvasFrameClass =
    canvasAspect === 'wide'
      ? 'w-[min(100%,940px)] aspect-[4/3] sm:aspect-[16/10] max-h-[66vh] mx-auto rounded-2xl bg-[var(--canvas-paper)] border border-[var(--border-subtle)] overflow-hidden'
      : 'w-[min(100%,68vh,720px)] aspect-square mx-auto rounded-2xl bg-[var(--canvas-paper)] border border-[var(--border-subtle)] overflow-hidden';

  return (
    <div className="space-y-5">
      {/* Top Item, Typography & Board Configuration Bar */}
      <div className="bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <label className="md:col-span-4 space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
          <span>Target Learning Item</span>
          <select
            value={selectedItem?.id ?? ''}
            onChange={(e) => setSelectedItemId(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
          >
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                [{item.language.toUpperCase()} · {item.moduleType}] {item.symbol} — {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="md:col-span-2 space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
          <span>Guide Text</span>
          <input
            type="text"
            dir={selectedItem?.language === 'ur' ? 'rtl' : 'ltr'}
            value={guideText}
            onChange={(e) => setGuideText(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
          />
        </label>

        <label className="md:col-span-4 space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
          <span>Guide Typography</span>
          <select
            value={fontFamily}
            onChange={(e) => setFontFamily(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
          >
            {FONT_PRESETS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>

        <label className="md:col-span-2 space-y-1.5 text-xs font-semibold text-[var(--text-secondary)]">
          <span className="flex items-center justify-between tabular-nums">
            <span>Scale</span>
            <span>{Math.round(guideScale * 100)}%</span>
          </span>
          <input
            type="range"
            min={0.6}
            max={1.3}
            step={0.05}
            value={guideScale}
            onChange={(e) => setGuideScale(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)] h-10"
          />
        </label>
      </div>

      {/* Full-Width Centered Authoring Canvas Stage (never squished by side inspector) */}
      <div className="paper-sheet rounded-3xl p-4 sm:p-6 space-y-4">
        {/* Primary Drawing & Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Draw Stroke / Dot + Square/Wide Board Aspect */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl">
              <button
                type="button"
                onClick={() => setTool('stroke')}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  tool === 'stroke'
                    ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Draw Stroke</span>
              </button>
              <button
                type="button"
                onClick={() => setTool('dot')}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  tool === 'dot'
                    ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <CircleDot className="w-3.5 h-3.5" />
                <span>Nuqta / Dot</span>
              </button>
            </div>

            {/* Canvas Aspect Selector (Square 1:1 | Wide 16:10) */}
            <div
              role="group"
              aria-label="Canvas aspect ratio"
              className="inline-flex items-center p-1 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-xl"
            >
              <button
                type="button"
                aria-pressed={canvasAspect === 'square'}
                onClick={() => setCanvasAspect('square')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  canvasAspect === 'square'
                    ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Square className="w-3.5 h-3.5" />
                <span>Square 1:1</span>
              </button>
              <button
                type="button"
                aria-pressed={canvasAspect === 'wide'}
                onClick={() => setCanvasAspect('wide')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  canvasAspect === 'wide'
                    ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <RectangleHorizontal className="w-3.5 h-3.5" />
                <span>Wide 16:10</span>
              </button>
            </div>
          </div>

          {/* Right: Preview, Undo, Clear, Save, Open Floating Inspector */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (strokes.length === 0) return;
                previewRef.current = { active: true, strokeIdx: 0, t: 0 };
                setIsPreviewing(true);
              }}
              disabled={strokes.length === 0 || isPreviewing}
              className="min-h-[42px] px-3.5 rounded-xl bg-[var(--surface-wood)] hover:bg-[var(--surface-tray)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-45"
            >
              <Play className="w-3.5 h-3.5 fill-current text-[var(--accent-primary)]" />
              <span>{isPreviewing ? 'Previewing...' : 'Preview'}</span>
            </button>

            <button
              type="button"
              onClick={() => setStrokes((prev) => prev.slice(0, -1))}
              disabled={strokes.length === 0}
              title="Undo last stroke"
              className="min-h-[42px] px-3 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-wood)] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onClick={() => setStrokes([])}
              disabled={strokes.length === 0}
              title="Clear all strokes"
              className="min-h-[42px] px-3 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="wood-block wood-block-success min-h-[42px] px-4 rounded-xl text-white font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Path</span>
            </button>

            <button
              type="button"
              onClick={() => setIsInspectorOpen(true)}
              className="min-h-[42px] px-3.5 rounded-xl bg-[var(--surface-wood)] hover:bg-[var(--surface-tray)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer tabular-nums"
            >
              <PanelRight className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Strokes &amp; JSON ({strokes.length})</span>
            </button>
          </div>
        </div>

        {/* Precision Curvature & Nib Width Secondary Control Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)] text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Capture Detail (RDP Epsilon) */}
            <div className="inline-flex items-center gap-1.5">
              <span className="font-semibold text-[var(--text-secondary)]">Detail:</span>
              <div className="inline-flex items-center p-0.5 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-lg">
                {CAPTURE_DETAIL_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.hint}
                    onClick={() => setCaptureDetail(opt.id)}
                    className={`min-h-[34px] px-2.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      captureDetail === opt.id
                        ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Curve Mode (Smooth Catmull-Rom Spline vs Linear) */}
            <div className="inline-flex items-center gap-1.5">
              <span className="font-semibold text-[var(--text-secondary)]">Curve:</span>
              <div className="inline-flex items-center p-0.5 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-lg">
                <button
                  type="button"
                  onClick={() => setCurveMode('catmull-rom')}
                  className={`min-h-[34px] px-2.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    curveMode === 'catmull-rom'
                      ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Smooth Spline
                </button>
                <button
                  type="button"
                  onClick={() => setCurveMode('linear')}
                  className={`min-h-[34px] px-2.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    curveMode === 'linear'
                      ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Linear
                </button>
              </div>
            </div>

            {/* Nib Width Preview (Thin | Med | Bold) */}
            <div className="inline-flex items-center gap-1.5">
              <span className="font-semibold text-[var(--text-secondary)]">Preview Nib:</span>
              <div className="inline-flex items-center p-0.5 bg-[var(--surface-wood)] border border-[var(--border-subtle)] rounded-lg">
                {(
                  [
                    { id: 'thin', label: 'Thin' },
                    { id: 'medium', label: 'Med' },
                    { id: 'bold', label: 'Bold' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPreviewWidthPreset(opt.id)}
                    className={`min-h-[34px] px-2.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      previewWidthPreset === opt.id
                        ? 'bg-[var(--surface-paper)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowVertices((v) => !v)}
              className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                showVertices
                  ? 'bg-[var(--surface-wood)] border-[var(--border-strong)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {showVertices ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>Curve Points</span>
            </button>

            <button
              type="button"
              onClick={handleSmoothAllStrokes}
              disabled={strokes.length === 0}
              title="Resample curved strokes with dense centripetal Catmull-Rom curvature points"
              className="min-h-[36px] px-3 rounded-lg bg-[var(--surface-wood)] hover:bg-[var(--surface-tray)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--accent-guide)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-40"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Smooth &amp; Densify</span>
            </button>
          </div>
        </div>

        {/* Save / Smooth Status Banner */}
        {saveNotice && (
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-success)] bg-[var(--accent-success)]/10 border border-[var(--accent-success)]/25 rounded-xl px-3.5 py-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{saveNotice}</span>
          </div>
        )}

        {/* Expanded Adaptive Authoring Canvas */}
        <div className={authoringCanvasFrameClass}>
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full h-full touch-none cursor-crosshair block"
          />
        </div>

        <p className="text-xs text-[var(--text-secondary)] text-center tabular-nums">
          Draw each stroke in exact writing order ({strokes.length} strokes · {totalPointCount} normalized curvature points · ε = {activeCaptureOption.epsilon}).
        </p>
      </div>

      {/* Snap-to-Edge Pull Tab on Right Edge (opens floating Strokes & JSON Drawer without resizing canvas) */}
      {!isInspectorOpen && (
        <button
          type="button"
          onClick={() => setIsInspectorOpen(true)}
          aria-label="Open Recorded Strokes and JSON Inspector"
          className="hidden sm:flex fixed right-0 top-1/2 -translate-y-1/2 z-40 flex-col items-center justify-center gap-1.5 min-h-[82px] px-2.5 py-3 bg-[var(--surface-paper)] hover:bg-[var(--surface-wood)] border border-r-0 border-[var(--border-strong)] rounded-l-2xl shadow-lg text-[var(--text-primary)] cursor-pointer transition-colors"
        >
          <PanelRight className="w-4 h-4 text-[var(--accent-primary)]" />
          <span className="text-[11px] font-bold tracking-tight">Strokes</span>
          <span className="text-[10px] font-mono font-bold text-[var(--accent-guide)] tabular-nums">
            {strokes.length} · {totalPointCount}p
          </span>
        </button>
      )}

      {/* Floating Retractable Strokes & JSON Overlay Drawer */}
      <AnimatePresence>
        {isInspectorOpen && (
          <motion.div
            key="author-drawer-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setIsInspectorOpen(false)}
            className="fixed inset-0 z-50 bg-[var(--surface-scrim)] backdrop-blur-[2px]"
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Recorded strokes and normalized JSON inspector"
              initial={{ x: 440 }}
              animate={{ x: 0 }}
              exit={{ x: 440 }}
              transition={{ duration: 0.19, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="fixed top-0 bottom-0 right-0 w-[380px] sm:w-[440px] max-w-[94vw] bg-[var(--surface-paper)] border-l border-[var(--border-subtle)] rounded-l-3xl shadow-2xl flex flex-col"
            >
              {/* Drawer Header */}
              <div className="px-5 pt-5 pb-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)] truncate">
                    Recorded Strokes ({strokes.length})
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                    {totalPointCount} pts · {canvasAspect} · {curveMode}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      triggerTextDownload(
                        `trace_${selectedItem?.id ?? 'item'}.json`,
                        buildCurrentTraceJson(),
                        'application/json'
                      )
                    }
                    className="min-h-[38px] px-3 rounded-xl bg-[var(--surface-wood)] hover:bg-[var(--surface-tray)] text-xs font-semibold text-[var(--accent-guide)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsInspectorOpen(false)}
                    aria-label="Close strokes drawer"
                    className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-wood)] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Scrollable Strokes & JSON Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {strokes.length === 0 ? (
                  <div className="rounded-xl bg-[var(--surface-wood)]/60 p-6 text-center text-sm text-[var(--text-secondary)]">
                    Draw on the canvas to record stroke 1, or switch to Nuqta / Dot for single-tap dots.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {strokes.map((stroke, idx) => {
                      const color = STROKE_COLORS[idx % STROKE_COLORS.length];
                      const canSmooth = !stroke.isDot && stroke.points.length >= 3;
                      return (
                        <div
                          key={stroke.id}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-input)] p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-6 h-6 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums"
                                style={{ backgroundColor: color }}
                              >
                                {idx + 1}
                              </span>
                              <span className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                                {stroke.isDot ? 'Dot (1 pt)' : `${stroke.points.length} pts`}
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              {canSmooth && (
                                <button
                                  type="button"
                                  onClick={() => handleSmoothSingleStroke(idx)}
                                  title="Smooth & densify curvature points on this stroke"
                                  className="h-7 px-2 rounded-md border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--accent-guide)] hover:bg-[var(--surface-wood)] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Sparkles className="w-3 h-3" />
                                  <span>Smooth</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => moveStroke(idx, -1)}
                                disabled={idx === 0}
                                aria-label="Move stroke earlier"
                                className="w-7 h-7 rounded-md border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-wood)] cursor-pointer disabled:opacity-30"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveStroke(idx, 1)}
                                disabled={idx === strokes.length - 1}
                                aria-label="Move stroke later"
                                className="w-7 h-7 rounded-md border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-wood)] cursor-pointer disabled:opacity-30"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setStrokes((prev) =>
                                    prev
                                      .filter((_, i) => i !== idx)
                                      .map((s, newIdx) => ({ ...s, strokeIndex: newIdx }))
                                  )
                                }
                                aria-label="Delete stroke"
                                className="w-7 h-7 rounded-md border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <input
                            type="text"
                            value={stroke.directionHint ?? ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setStrokes((prev) =>
                                prev.map((s, i) => (i === idx ? { ...s, directionHint: val } : s))
                              );
                            }}
                            placeholder="Optional hint (e.g. Top to bottom)"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowJson((v) => !v)}
                  className="w-full min-h-[40px] rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-wood)] cursor-pointer"
                >
                  {showJson ? 'Hide Normalized JSON Payload' : 'Inspect Normalized JSON Payload'}
                </button>

                {showJson && (
                  <pre className="p-3.5 rounded-xl bg-[#16191D] text-[#EFE9DC] border border-[var(--border-subtle)] text-[11px] font-mono overflow-x-auto max-h-72 leading-relaxed">
                    {buildCurrentTraceJson()}
                  </pre>
                )}
              </div>

              {/* Drawer Sticky Save Footer */}
              <div className="p-4 border-t border-[var(--border-subtle)] space-y-2.5 bg-[var(--surface-paper)] rounded-bl-3xl">
                {saveNotice && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-success)] bg-[var(--accent-success)]/10 rounded-xl px-3 py-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{saveNotice}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  className="wood-block wood-block-success w-full min-h-[48px] rounded-xl text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Trace Path to Local Database</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
