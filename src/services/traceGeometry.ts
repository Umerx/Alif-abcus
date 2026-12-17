import {
  NormalizedPoint,
  StrokeWidthPreset,
  TraceCurveMode,
  TraceStroke,
} from '../types/curriculum';

export interface CanvasPoint {
  x: number;
  y: number;
}

export interface StrokeVisualMetrics {
  runwayOuterWidth: number;
  runwayInnerWidth: number;
  completedInkWidth: number;
  corridorInkWidth: number;
  freehandInkWidth: number;
  dashedGuideWidth: number;
  demoRibbonWidth: number;
  puckRadius: number;
  dotRadius: number;
  completedDotRadius: number;
  upcomingDotRadius: number;
  authorStrokeWidth: number;
  vertexDotRadius: number;
}

export function clamp01(val: number): number {
  return Math.max(0, Math.min(1, Number(val.toFixed(4))));
}

export function normalizePoint(
  clientX: number,
  clientY: number,
  rect: DOMRect
): NormalizedPoint {
  const x = (clientX - rect.left) / Math.max(1, rect.width);
  const y = (clientY - rect.top) / Math.max(1, rect.height);
  return { x: clamp01(x), y: clamp01(y) };
}

export function denormalizePoint(
  pt: NormalizedPoint,
  width: number,
  height: number
): CanvasPoint {
  return {
    x: pt.x * width,
    y: pt.y * height,
  };
}

export function distance(a: NormalizedPoint, b: NormalizedPoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function polylineLength(points: NormalizedPoint[]): number {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += distance(points[i - 1], points[i]);
  }
  return total;
}

/**
 * Computes slimmer, aspect-safe visual stroke dimensions anchored to the shortest edge
 * so wide word boards and large desktop canvases stay crisp and calligraphy-proportioned.
 */
export function getStrokeVisualMetrics(
  width: number,
  height: number,
  preset: StrokeWidthPreset = 'medium'
): StrokeVisualMetrics {
  const base = Math.max(200, Math.min(width, height));

  if (preset === 'thin') {
    return {
      runwayOuterWidth: Math.min(34, Math.max(16, base * 0.056)),
      runwayInnerWidth: Math.min(24, Math.max(11, base * 0.04)),
      completedInkWidth: Math.min(20, Math.max(10, base * 0.032)),
      corridorInkWidth: Math.min(16, Math.max(8, base * 0.025)),
      freehandInkWidth: Math.min(16, Math.max(8, base * 0.026)),
      dashedGuideWidth: 2.0,
      demoRibbonWidth: Math.min(16, Math.max(9, base * 0.026)),
      puckRadius: Math.min(19, Math.max(14, base * 0.034)),
      dotRadius: Math.min(20, Math.max(14, base * 0.033)),
      completedDotRadius: Math.min(16, Math.max(10, base * 0.026)),
      upcomingDotRadius: Math.min(13, Math.max(8, base * 0.021)),
      authorStrokeWidth: Math.min(7, Math.max(4.5, base * 0.011)),
      vertexDotRadius: 3.5,
    };
  }

  if (preset === 'bold') {
    return {
      runwayOuterWidth: Math.min(58, Math.max(26, base * 0.094)),
      runwayInnerWidth: Math.min(44, Math.max(19, base * 0.07)),
      completedInkWidth: Math.min(36, Math.max(16, base * 0.058)),
      corridorInkWidth: Math.min(28, Math.max(13, base * 0.046)),
      freehandInkWidth: Math.min(28, Math.max(13, base * 0.046)),
      dashedGuideWidth: 2.8,
      demoRibbonWidth: Math.min(28, Math.max(14, base * 0.044)),
      puckRadius: Math.min(25, Math.max(18, base * 0.048)),
      dotRadius: Math.min(28, Math.max(18, base * 0.044)),
      completedDotRadius: Math.min(23, Math.max(14, base * 0.036)),
      upcomingDotRadius: Math.min(18, Math.max(11, base * 0.028)),
      authorStrokeWidth: Math.min(11, Math.max(7, base * 0.018)),
      vertexDotRadius: 4.5,
    };
  }

  // 'medium' — new slimmer precision default (~35% thinner than legacy chunky widths)
  return {
    runwayOuterWidth: Math.min(46, Math.max(21, base * 0.074)),
    runwayInnerWidth: Math.min(34, Math.max(15, base * 0.054)),
    completedInkWidth: Math.min(28, Math.max(13, base * 0.044)),
    corridorInkWidth: Math.min(22, Math.max(10, base * 0.035)),
    freehandInkWidth: Math.min(22, Math.max(10, base * 0.035)),
    dashedGuideWidth: 2.4,
    demoRibbonWidth: Math.min(22, Math.max(11, base * 0.034)),
    puckRadius: Math.min(22, Math.max(16, base * 0.042)),
    dotRadius: Math.min(24, Math.max(16, base * 0.038)),
    completedDotRadius: Math.min(19, Math.max(12, base * 0.031)),
    upcomingDotRadius: Math.min(15, Math.max(9.5, base * 0.024)),
    authorStrokeWidth: Math.min(8.5, Math.max(5.5, base * 0.014)),
    vertexDotRadius: 4.0,
  };
}

/**
 * Resamples a polyline into evenly spaced points along arc length.
 */
export function resamplePolyline(
  points: NormalizedPoint[],
  count: number
): NormalizedPoint[] {
  if (points.length === 0) return [];
  if (points.length === 1 || count <= 1) return [points[0]];

  const totalLen = polylineLength(points);
  if (totalLen < 0.0001) return [points[0]];

  const result: NormalizedPoint[] = [points[0]];
  const step = totalLen / (count - 1);
  let accumulated = 0;
  let segStart = points[0];
  let idx = 1;

  while (idx < points.length && result.length < count) {
    const segEnd = points[idx];
    const segLen = distance(segStart, segEnd);
    if (accumulated + segLen >= step) {
      const ratio = (step - accumulated) / Math.max(segLen, 1e-6);
      const nx = segStart.x + (segEnd.x - segStart.x) * ratio;
      const ny = segStart.y + (segEnd.y - segStart.y) * ratio;
      const nextPt = { x: clamp01(nx), y: clamp01(ny) };
      result.push(nextPt);
      segStart = nextPt;
      accumulated = 0;
    } else {
      accumulated += segLen;
      segStart = segEnd;
      idx++;
    }
  }

  while (result.length < count) {
    result.push(points[points.length - 1]);
  }

  return result;
}

/**
 * Removes consecutive near-duplicate points that destabilize spline tangents.
 */
function deduplicatePoints(points: NormalizedPoint[], minGap = 0.0008): NormalizedPoint[] {
  if (points.length <= 1) return points;
  const out: NormalizedPoint[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (distance(out[out.length - 1], points[i]) >= minGap || i === points.length - 1) {
      out.push(points[i]);
    }
  }
  return out;
}

/**
 * Computes interior turn angle in degrees at vertex B for segments A->B->C.
 * Returns 180 for a straight line, 90 for a right-angle corner, 0 for a hairpin reversal.
 */
function vertexAngleDegrees(
  a: NormalizedPoint,
  b: NormalizedPoint,
  c: NormalizedPoint
): number {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const m1 = Math.hypot(v1x, v1y);
  const m2 = Math.hypot(v2x, v2y);
  if (m1 < 1e-6 || m2 < 1e-6) return 180;
  const cosVal = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (m1 * m2)));
  return (Math.acos(cosVal) * 180) / Math.PI;
}

/**
 * Evaluates a single centripetal Catmull-Rom spline span between p1 and p2 (alpha = 0.5).
 * Centripetal parameterization prevents cusps and self-intersections on tight curves.
 */
function evaluateCentripetalSpan(
  p0: NormalizedPoint,
  p1: NormalizedPoint,
  p2: NormalizedPoint,
  p3: NormalizedPoint,
  steps: number
): NormalizedPoint[] {
  const alpha = 0.5;
  const dt0 = Math.max(1e-4, Math.pow(distance(p0, p1), alpha));
  const dt1 = Math.max(1e-4, Math.pow(distance(p1, p2), alpha));
  const dt2 = Math.max(1e-4, Math.pow(distance(p2, p3), alpha));

  const t0 = 0;
  const t1 = t0 + dt0;
  const t2 = t1 + dt1;
  const t3 = t2 + dt2;

  const spanPts: NormalizedPoint[] = [];
  for (let s = 1; s <= steps; s++) {
    const t = t1 + ((t2 - t1) * s) / steps;

    const A1x = ((t1 - t) / (t1 - t0)) * p0.x + ((t - t0) / (t1 - t0)) * p1.x;
    const A1y = ((t1 - t) / (t1 - t0)) * p0.y + ((t - t0) / (t1 - t0)) * p1.y;

    const A2x = ((t2 - t) / (t2 - t1)) * p1.x + ((t - t1) / (t2 - t1)) * p2.x;
    const A2y = ((t2 - t) / (t2 - t1)) * p1.y + ((t - t1) / (t2 - t1)) * p2.y;

    const A3x = ((t3 - t) / (t3 - t2)) * p2.x + ((t - t2) / (t3 - t2)) * p3.x;
    const A3y = ((t3 - t) / (t3 - t2)) * p2.y + ((t - t2) / (t3 - t2)) * p3.y;

    const B1x = ((t2 - t) / (t2 - t0)) * A1x + ((t - t0) / (t2 - t0)) * A2x;
    const B1y = ((t2 - t) / (t2 - t0)) * A1y + ((t - t0) / (t2 - t0)) * A2y;

    const B2x = ((t3 - t) / (t3 - t1)) * A2x + ((t - t1) / (t3 - t1)) * A3x;
    const B2y = ((t3 - t) / (t3 - t1)) * A2y + ((t - t1) / (t3 - t1)) * A3y;

    const Cx = ((t2 - t) / (t2 - t1)) * B1x + ((t - t1) / (t2 - t1)) * B2x;
    const Cy = ((t2 - t) / (t2 - t1)) * B1y + ((t - t1) / (t2 - t1)) * B2y;

    spanPts.push({ x: clamp01(Cx), y: clamp01(Cy) });
  }
  return spanPts;
}

/**
 * Evaluates a smooth centripetal Catmull-Rom curve through all control points while
 * preserving crisp corners where interior turn angles are sharper than cornerAngleThresholdDeg.
 */
export function evaluateCatmullRomCurve(
  rawPoints: NormalizedPoint[],
  segmentsPerSpan = 8,
  preserveCorners = true,
  cornerAngleThresholdDeg = 115
): NormalizedPoint[] {
  const pts = deduplicatePoints(rawPoints);
  if (pts.length <= 2) return pts;

  // Split polyline into smooth sub-chains at sharp corners so angular letters stay crisp
  const chains: NormalizedPoint[][] = [];
  if (preserveCorners) {
    let currentChain: NormalizedPoint[] = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      currentChain.push(pts[i]);
      const angle = vertexAngleDegrees(pts[i - 1], pts[i], pts[i + 1]);
      if (angle < cornerAngleThresholdDeg) {
        chains.push(currentChain);
        currentChain = [pts[i]];
      }
    }
    currentChain.push(pts[pts.length - 1]);
    chains.push(currentChain);
  } else {
    chains.push(pts);
  }

  const output: NormalizedPoint[] = [pts[0]];
  for (const chain of chains) {
    if (chain.length <= 2) {
      for (let i = 1; i < chain.length; i++) {
        output.push(chain[i]);
      }
      continue;
    }

    for (let i = 0; i < chain.length - 1; i++) {
      const p1 = chain[i];
      const p2 = chain[i + 1];
      const p0 =
        i > 0
          ? chain[i - 1]
          : { x: p1.x + (p1.x - p2.x), y: p1.y + (p1.y - p2.y) };
      const p3 =
        i + 2 < chain.length
          ? chain[i + 2]
          : { x: p2.x + (p2.x - p1.x), y: p2.y + (p2.y - p1.y) };

      const span = evaluateCentripetalSpan(p0, p1, p2, p3, segmentsPerSpan);
      output.push(...span);
    }
  }

  return output;
}

/**
 * Smooths and densifies curved strokes into evenly spaced high-resolution JSON curvature points,
 * while keeping straight 2-point strokes minimal and sharp corners intact.
 */
export function smoothAndDensifyStrokePoints(
  points: NormalizedPoint[],
  targetSpacing = 0.032,
  maxPoints = 44
): NormalizedPoint[] {
  const clean = deduplicatePoints(points, 0.001);
  if (clean.length <= 2) return clean;

  // Split at sharp corners so corners remain exact vertices in the output JSON
  const chains: NormalizedPoint[][] = [];
  let current: NormalizedPoint[] = [clean[0]];
  for (let i = 1; i < clean.length - 1; i++) {
    current.push(clean[i]);
    if (vertexAngleDegrees(clean[i - 1], clean[i], clean[i + 1]) < 115) {
      chains.push(current);
      current = [clean[i]];
    }
  }
  current.push(clean[clean.length - 1]);
  chains.push(current);

  const result: NormalizedPoint[] = [clean[0]];
  for (const chain of chains) {
    if (chain.length <= 2) {
      for (let i = 1; i < chain.length; i++) {
        result.push(chain[i]);
      }
      continue;
    }
    const denseSpline = evaluateCatmullRomCurve(chain, 10, false);
    const chainLen = polylineLength(denseSpline);
    const desiredCount = Math.max(
      chain.length,
      Math.min(maxPoints, Math.round(chainLen / targetSpacing) + 1)
    );
    const resampled = resamplePolyline(denseSpline, desiredCount);
    for (let i = 1; i < resampled.length; i++) {
      result.push(resampled[i]);
    }
  }

  return result;
}

/**
 * Draws a stroke onto a 2D canvas using smooth spline evaluation or straight segments.
 */
export function tracePolylineOnCanvas(
  ctx: CanvasRenderingContext2D,
  points: NormalizedPoint[],
  width: number,
  height: number,
  curveMode: TraceCurveMode = 'catmull-rom'
): void {
  if (points.length === 0) return;
  const renderPts =
    curveMode === 'catmull-rom' && points.length >= 3
      ? evaluateCatmullRomCurve(points, 6, true)
      : points;

  ctx.beginPath();
  renderPts.forEach((p, idx) => {
    const cp = denormalizePoint(p, width, height);
    if (idx === 0) ctx.moveTo(cp.x, cp.y);
    else ctx.lineTo(cp.x, cp.y);
  });
}

/**
 * Ramer-Douglas-Peucker simplification to keep admin-recorded trace JSON compact and clean.
 * Default epsilon tightened to 0.0028 to preserve smooth curvature points.
 */
export function simplifyPolyline(
  points: NormalizedPoint[],
  epsilon = 0.0028
): NormalizedPoint[] {
  if (points.length <= 2) return points;

  const first = points[0];
  const last = points[points.length - 1];
  let maxDist = 0;
  let maxIdx = 0;

  for (let i = 1; i < points.length - 1; i++) {
    const d = perpendicularDistance(points[i], first, last);
    if (d > maxDist) {
      maxDist = d;
      maxIdx = i;
    }
  }

  if (maxDist > epsilon) {
    const left = simplifyPolyline(points.slice(0, maxIdx + 1), epsilon);
    const right = simplifyPolyline(points.slice(maxIdx), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

function perpendicularDistance(
  p: NormalizedPoint,
  a: NormalizedPoint,
  b: NormalizedPoint
): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const mag = Math.hypot(dx, dy);
  if (mag < 1e-6) return distance(p, a);
  const u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (mag * mag)));
  const proj = { x: a.x + u * dx, y: a.y + u * dy };
  return distance(p, proj);
}

/**
 * Evaluates point and tangent angle along a stroke at normalized time t in [0..1].
 */
export function sampleStrokeAt(
  stroke: TraceStroke,
  t: number,
  curveMode: TraceCurveMode = 'catmull-rom'
): { point: NormalizedPoint; angle: number } {
  const rawPts = stroke.points;
  if (rawPts.length === 0) return { point: { x: 0.5, y: 0.5 }, angle: 0 };
  if (rawPts.length === 1 || stroke.isDot) {
    return { point: rawPts[0], angle: 0 };
  }

  const pts =
    curveMode === 'catmull-rom' && rawPts.length >= 3
      ? evaluateCatmullRomCurve(rawPts, 6, true)
      : rawPts;

  const clampedT = Math.max(0, Math.min(1, t));
  const totalLen = polylineLength(pts);
  if (totalLen < 1e-5) {
    return { point: pts[0], angle: 0 };
  }

  const targetDist = totalLen * clampedT;
  let walked = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const segLen = distance(a, b);
    if (walked + segLen >= targetDist || i === pts.length - 1) {
      const localT = segLen < 1e-6 ? 0 : Math.min(1, (targetDist - walked) / segLen);
      return {
        point: {
          x: a.x + (b.x - a.x) * localT,
          y: a.y + (b.y - a.y) * localT,
        },
        angle: Math.atan2(b.y - a.y, b.x - a.x),
      };
    }
    walked += segLen;
  }

  const last = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  return { point: last, angle: Math.atan2(last.y - prev.y, last.x - prev.x) };
}

/**
 * Builds evenly spaced checkpoints for kid-friendly stroke tracing validation (ages 3-6).
 */
export function buildStrokeCheckpoints(stroke: TraceStroke): NormalizedPoint[] {
  if (stroke.isDot || stroke.points.length <= 1) {
    return stroke.points.length > 0 ? [stroke.points[0]] : [];
  }
  const smooth = evaluateCatmullRomCurve(stroke.points, 6, true);
  const len = polylineLength(smooth);
  const checkpointCount = Math.max(4, Math.min(16, Math.round(len * 24)));
  return resamplePolyline(smooth, checkpointCount);
}

/**
 * Advances checkpoint index generously so ages 3-6 children succeed smoothly while staying near the path.
 */
export function advanceCheckpointProgress(
  point: NormalizedPoint,
  checkpoints: NormalizedPoint[],
  currentCheckpointIndex: number,
  tolerance = 0.145
): number {
  if (checkpoints.length === 0) return 0;
  let nextIdx = currentCheckpointIndex;
  const maxLookAhead = Math.min(checkpoints.length - 1, nextIdx + 2);
  for (let i = nextIdx; i <= maxLookAhead; i++) {
    if (distance(point, checkpoints[i]) <= tolerance) {
      nextIdx = i + 1;
    }
  }
  return nextIdx;
}

export function isPointNearStroke(
  point: NormalizedPoint,
  stroke: TraceStroke,
  tolerance = 0.17
): boolean {
  if (stroke.points.length === 0) return false;
  if (stroke.isDot || stroke.points.length === 1) {
    return distance(point, stroke.points[0]) <= tolerance;
  }
  for (let i = 1; i < stroke.points.length; i++) {
    if (perpendicularDistance(point, stroke.points[i - 1], stroke.points[i]) <= tolerance) {
      return true;
    }
  }
  return false;
}

export interface StrokeArcTable {
  samples: NormalizedPoint[];
  angles: number[];
  totalLength: number;
  isDot: boolean;
}

/**
 * Precomputes an evenly-spaced spline arc-length lookup table for silky 60fps puck movement,
 * partial stroke slicing, and loop-safe forward projection.
 */
export function buildStrokeArcTable(
  stroke: TraceStroke,
  curveMode: TraceCurveMode = 'catmull-rom'
): StrokeArcTable {
  if (stroke.points.length === 0) {
    return {
      samples: [{ x: 0.5, y: 0.5 }],
      angles: [0],
      totalLength: 0,
      isDot: true,
    };
  }
  if (stroke.isDot || stroke.points.length === 1) {
    return {
      samples: [stroke.points[0]],
      angles: [0],
      totalLength: 0,
      isDot: true,
    };
  }

  const baseCurve =
    curveMode === 'catmull-rom' && stroke.points.length >= 3
      ? evaluateCatmullRomCurve(stroke.points, 8, true)
      : stroke.points;

  const totalLength = polylineLength(baseCurve);
  if (totalLength < 1e-4) {
    return {
      samples: [stroke.points[0]],
      angles: [0],
      totalLength: 0,
      isDot: true,
    };
  }

  const sampleCount = Math.max(60, Math.min(180, Math.round(totalLength * 220)));
  const samples = resamplePolyline(baseCurve, sampleCount);
  const angles: number[] = new Array(samples.length).fill(0);

  for (let i = 0; i < samples.length; i++) {
    const prevIdx = Math.max(0, i - 2);
    const nextIdx = Math.min(samples.length - 1, i + 2);
    const a = samples[prevIdx];
    const b = samples[nextIdx];
    if (distance(a, b) > 1e-5) {
      angles[i] = Math.atan2(b.y - a.y, b.x - a.x);
    } else if (i > 0) {
      angles[i] = angles[i - 1];
    }
  }

  return {
    samples,
    angles,
    totalLength,
    isDot: false,
  };
}

/**
 * Evaluates exact interpolated point and tangent angle at normalized arc progress t in [0..1].
 */
export function sampleArcTableAt(
  table: StrokeArcTable,
  t: number
): { point: NormalizedPoint; angle: number } {
  if (table.samples.length === 0) {
    return { point: { x: 0.5, y: 0.5 }, angle: 0 };
  }
  if (table.isDot || table.samples.length === 1) {
    return { point: table.samples[0], angle: 0 };
  }

  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (table.samples.length - 1);
  const idx = Math.floor(scaled);
  const nextIdx = Math.min(table.samples.length - 1, idx + 1);
  const frac = scaled - idx;

  const p0 = table.samples[idx];
  const p1 = table.samples[nextIdx];
  const point = {
    x: p0.x + (p1.x - p0.x) * frac,
    y: p0.y + (p1.y - p0.y) * frac,
  };

  // Shortest-arc angular interpolation so arrows never spin wildly across +/-PI
  const a0 = table.angles[idx];
  const a1 = table.angles[nextIdx];
  let delta = a1 - a0;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;

  return {
    point,
    angle: a0 + delta * frac,
  };
}

/**
 * Extracts the exact polyline segment along the stroke from startT to endT (both in [0..1]).
 */
export function sliceArcTable(
  table: StrokeArcTable,
  startT: number,
  endT: number
): NormalizedPoint[] {
  if (table.samples.length === 0) return [];
  if (table.isDot || table.samples.length === 1) return [table.samples[0]];

  const sT = Math.max(0, Math.min(1, startT));
  const eT = Math.max(sT, Math.min(1, endT));
  if (eT - sT < 1e-4) {
    return [sampleArcTableAt(table, sT).point];
  }

  const maxIdx = table.samples.length - 1;
  const startIdx = Math.ceil(sT * maxIdx);
  const endIdx = Math.floor(eT * maxIdx);

  const out: NormalizedPoint[] = [sampleArcTableAt(table, sT).point];
  for (let i = startIdx; i <= endIdx; i++) {
    out.push(table.samples[i]);
  }
  out.push(sampleArcTableAt(table, eT).point);
  return out;
}

export interface ForwardProjectionResult {
  nextT: number;
  distanceToTrack: number;
  onTrack: boolean;
  advanced: boolean;
}

/**
 * Projects a touch point onto a bounded forward window along the active stroke so
 * loops and self-crossings follow the exact pedagogical direction without shortcuts.
 */
export function projectForwardOnArcTable(
  point: NormalizedPoint,
  table: StrokeArcTable,
  currentT: number,
  options?: {
    maxLookAhead?: number;
    maxDistance?: number;
    backSlack?: number;
  }
): ForwardProjectionResult {
  if (table.isDot || table.samples.length <= 1) {
    const d = table.samples.length > 0 ? distance(point, table.samples[0]) : 1;
    const maxDist = options?.maxDistance ?? 0.2;
    const onTrack = d <= maxDist;
    return {
      nextT: onTrack ? 1 : currentT,
      distanceToTrack: d,
      onTrack,
      advanced: onTrack && currentT < 1,
    };
  }

  const maxLookAhead = options?.maxLookAhead ?? 0.22;
  const maxDistance = options?.maxDistance ?? 0.19;
  const backSlack = options?.backSlack ?? 0.04;

  const maxIdx = table.samples.length - 1;
  const windowStartT = Math.max(0, currentT - backSlack);
  const windowEndT = Math.min(1, currentT + maxLookAhead);
  const startIdx = Math.max(0, Math.floor(windowStartT * maxIdx));
  const endIdx = Math.min(maxIdx, Math.ceil(windowEndT * maxIdx));

  let bestDist = Infinity;
  let bestT = currentT;

  for (let i = startIdx; i <= endIdx; i++) {
    const d = distance(point, table.samples[i]);
    const candidateT = i / maxIdx;
    if (d < bestDist - 0.0005 || (Math.abs(d - bestDist) <= 0.0005 && candidateT > bestT)) {
      bestDist = d;
      bestT = candidateT;
    }
  }

  // Refine segment projection around best index for sub-sample smoothness
  const bestIdx = Math.round(bestT * maxIdx);
  const refineNeighbors = [bestIdx - 1, bestIdx];
  for (const segStartIdx of refineNeighbors) {
    if (segStartIdx < startIdx || segStartIdx >= endIdx) continue;
    const a = table.samples[segStartIdx];
    const b = table.samples[segStartIdx + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const magSq = dx * dx + dy * dy;
    if (magSq < 1e-8) continue;
    const u = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / magSq));
    const proj = { x: a.x + u * dx, y: a.y + u * dy };
    const d = distance(point, proj);
    const refinedT = (segStartIdx + u) / maxIdx;
    if (d < bestDist) {
      bestDist = d;
      bestT = refinedT;
    }
  }

  const onTrack = bestDist <= maxDistance;
  if (!onTrack) {
    return {
      nextT: currentT,
      distanceToTrack: bestDist,
      onTrack: false,
      advanced: false,
    };
  }

  const monotonicT = Math.max(currentT, Math.min(1, bestT));
  return {
    nextT: monotonicT,
    distanceToTrack: bestDist,
    onTrack: true,
    advanced: monotonicT > currentT + 0.002,
  };
}

/**
 * Forgiving snap-to-complete threshold when a child lifts their finger near the end of a stroke.
 */
export function getStrokeFinishThreshold(table: StrokeArcTable): number {
  if (table.isDot) return 0.5;
  return table.totalLength < 0.28 ? 0.86 : 0.90;
}
