import {
  LearningItem,
  NormalizedPoint,
  TracePath,
  TraceStroke,
} from '../types/curriculum';
import { MULTI_WORD_SEEDS } from './multiWordSeeds';
import { smoothAndDensifyStrokePoints } from '../services/traceGeometry';

export const SEED_VERSION = 4;

export const SEED_TIME = '2026-01-15T09:00:00.000Z';

type PtTuple = [number, number];

function makeStroke(
  id: string,
  strokeIndex: number,
  pts: PtTuple[],
  directionHint?: string,
  isDot = false
): TraceStroke {
  const rawPoints: NormalizedPoint[] = pts.map(([x, y]) => ({
    x: Number(x.toFixed(4)),
    y: Number(y.toFixed(4)),
  }));
  const points =
    !isDot && rawPoints.length >= 3
      ? smoothAndDensifyStrokePoints(rawPoints, 0.036, 40)
      : rawPoints;
  return { id, strokeIndex, points, directionHint, isDot };
}

function arcPoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startDeg: number,
  endDeg: number,
  steps = 14
): PtTuple[] {
  const denseSteps = Math.max(14, Math.round(steps * 1.5));
  const pts: PtTuple[] = [];
  for (let i = 0; i <= denseSteps; i++) {
    const deg = startDeg + ((endDeg - startDeg) * i) / denseSteps;
    const rad = (deg * Math.PI) / 180;
    pts.push([
      Number((cx + Math.cos(rad) * rx).toFixed(4)),
      Number((cy + Math.sin(rad) * ry).toFixed(4)),
    ]);
  }
  return pts;
}

// ============================================================================
// 1. FULL ENGLISH ALPHABET (A - Z) WITH MULTI-STROKE PATHS
// ============================================================================

interface EnglishAlphaSeed {
  letter: string;
  lower: string;
  word: string;
  urduGloss: string;
  visualKey: string;
  accentTone: 'cedar' | 'sage' | 'cobalt' | 'ochre';
  strokes: Array<{ pts: PtTuple[]; hint: string; isDot?: boolean }>;
}

const ENGLISH_ALPHA_SEEDS: EnglishAlphaSeed[] = [
  {
    letter: 'A',
    lower: 'a',
    word: 'Apple',
    urduGloss: 'سیب',
    visualKey: 'apple',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.5, 0.16], [0.27, 0.82]], hint: 'Slant down left' },
      { pts: [[0.5, 0.16], [0.73, 0.82]], hint: 'Slant down right' },
      { pts: [[0.35, 0.58], [0.65, 0.58]], hint: 'Across the middle' },
    ],
  },
  {
    letter: 'B',
    lower: 'b',
    word: 'Ball',
    urduGloss: 'گیند',
    visualKey: 'ball',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.31, 0.17], [0.31, 0.82]], hint: 'Straight line down' },
      { pts: [[0.31, 0.17], [0.54, 0.17], ...arcPoints(0.54, 0.33, 0.16, 0.16, -90, 90, 8), [0.31, 0.49]], hint: 'Top curve around' },
      { pts: [[0.31, 0.49], [0.56, 0.49], ...arcPoints(0.56, 0.655, 0.17, 0.165, -90, 90, 8), [0.31, 0.82]], hint: 'Bottom curve around' },
    ],
  },
  {
    letter: 'C',
    lower: 'c',
    word: 'Cat',
    urduGloss: 'بلی',
    visualKey: 'cat',
    accentTone: 'ochre',
    strokes: [
      { pts: arcPoints(0.54, 0.5, 0.27, 0.32, -45, -315, 14), hint: 'Curve around left' },
    ],
  },
  {
    letter: 'D',
    lower: 'd',
    word: 'Duck',
    urduGloss: 'بطخ',
    visualKey: 'duck',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.31, 0.17], [0.31, 0.82]], hint: 'Straight line down' },
      { pts: [[0.31, 0.17], [0.48, 0.17], ...arcPoints(0.48, 0.495, 0.25, 0.325, -90, 90, 12), [0.31, 0.82]], hint: 'Big round belly' },
    ],
  },
  {
    letter: 'E',
    lower: 'e',
    word: 'Elephant',
    urduGloss: 'ہاتھی',
    visualKey: 'elephant',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.32, 0.18], [0.32, 0.82]], hint: 'Line straight down' },
      { pts: [[0.32, 0.18], [0.69, 0.18]], hint: 'Top bar across' },
      { pts: [[0.32, 0.5], [0.63, 0.5]], hint: 'Middle bar across' },
      { pts: [[0.32, 0.82], [0.69, 0.82]], hint: 'Bottom bar across' },
    ],
  },
  {
    letter: 'F',
    lower: 'f',
    word: 'Fish',
    urduGloss: 'مچھلی',
    visualKey: 'fish',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.34, 0.18], [0.34, 0.82]], hint: 'Line straight down' },
      { pts: [[0.34, 0.18], [0.7, 0.18]], hint: 'Top bar right' },
      { pts: [[0.34, 0.5], [0.62, 0.5]], hint: 'Middle bar right' },
    ],
  },
  {
    letter: 'G',
    lower: 'g',
    word: 'Grapes',
    urduGloss: 'انگور',
    visualKey: 'grapes',
    accentTone: 'sage',
    strokes: [
      { pts: arcPoints(0.52, 0.5, 0.27, 0.32, -45, -345, 14), hint: 'Curve around like C' },
      { pts: [[0.53, 0.52], [0.76, 0.52], [0.76, 0.8]], hint: 'Shelf in and down' },
    ],
  },
  {
    letter: 'H',
    lower: 'h',
    word: 'House',
    urduGloss: 'گھر',
    visualKey: 'house',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.3, 0.18], [0.3, 0.82]], hint: 'Left post down' },
      { pts: [[0.7, 0.18], [0.7, 0.82]], hint: 'Right post down' },
      { pts: [[0.3, 0.5], [0.7, 0.5]], hint: 'Bridge across' },
    ],
  },
  {
    letter: 'I',
    lower: 'i',
    word: 'Igloo',
    urduGloss: 'برف کا گھر',
    visualKey: 'igloo',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.5, 0.18], [0.5, 0.82]], hint: 'Center line down' },
      { pts: [[0.35, 0.18], [0.65, 0.18]], hint: 'Top cap across' },
      { pts: [[0.35, 0.82], [0.65, 0.82]], hint: 'Bottom base across' },
    ],
  },
  {
    letter: 'J',
    lower: 'j',
    word: 'Jug',
    urduGloss: 'جگ',
    visualKey: 'jug',
    accentTone: 'ochre',
    strokes: [
      { pts: [[0.6, 0.18], [0.6, 0.64], ...arcPoints(0.45, 0.64, 0.15, 0.17, 0, 175, 8)], hint: 'Down and hook left' },
      { pts: [[0.42, 0.18], [0.72, 0.18]], hint: 'Top hat across' },
    ],
  },
  {
    letter: 'K',
    lower: 'k',
    word: 'Kite',
    urduGloss: 'پتنگ',
    visualKey: 'kite',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.32, 0.18], [0.32, 0.82]], hint: 'Straight line down' },
      { pts: [[0.7, 0.18], [0.33, 0.52]], hint: 'Slant in to center' },
      { pts: [[0.42, 0.44], [0.71, 0.82]], hint: 'Kick leg down right' },
    ],
  },
  {
    letter: 'L',
    lower: 'l',
    word: 'Leaf',
    urduGloss: 'پتا',
    visualKey: 'leaf',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.34, 0.18], [0.34, 0.82]], hint: 'Line straight down' },
      { pts: [[0.34, 0.82], [0.69, 0.82]], hint: 'Foot across right' },
    ],
  },
  {
    letter: 'M',
    lower: 'm',
    word: 'Moon',
    urduGloss: 'چاند',
    visualKey: 'moon',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.24, 0.82], [0.24, 0.18]], hint: 'Left leg up' },
      { pts: [[0.24, 0.18], [0.5, 0.62]], hint: 'Slant down to valley' },
      { pts: [[0.5, 0.62], [0.76, 0.18]], hint: 'Slant up to peak' },
      { pts: [[0.76, 0.18], [0.76, 0.82]], hint: 'Right leg down' },
    ],
  },
  {
    letter: 'N',
    lower: 'n',
    word: 'Nest',
    urduGloss: 'گھونسلہ',
    visualKey: 'nest',
    accentTone: 'ochre',
    strokes: [
      { pts: [[0.3, 0.82], [0.3, 0.18]], hint: 'Left side up' },
      { pts: [[0.3, 0.18], [0.7, 0.82]], hint: 'Slide down right' },
      { pts: [[0.7, 0.82], [0.7, 0.18]], hint: 'Right side up' },
    ],
  },
  {
    letter: 'O',
    lower: 'o',
    word: 'Orange',
    urduGloss: 'مالٹا',
    visualKey: 'orange',
    accentTone: 'cedar',
    strokes: [
      { pts: arcPoints(0.5, 0.5, 0.27, 0.32, -90, -450, 16), hint: 'Full smooth circle' },
    ],
  },
  {
    letter: 'P',
    lower: 'p',
    word: 'Pear',
    urduGloss: 'ناشپاتی',
    visualKey: 'pear',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.33, 0.18], [0.33, 0.82]], hint: 'Line straight down' },
      { pts: [[0.33, 0.18], [0.55, 0.18], ...arcPoints(0.55, 0.35, 0.17, 0.17, -90, 90, 8), [0.33, 0.52]], hint: 'Top loop around' },
    ],
  },
  {
    letter: 'Q',
    lower: 'q',
    word: 'Quilt',
    urduGloss: 'رضائی',
    visualKey: 'quilt',
    accentTone: 'cobalt',
    strokes: [
      { pts: arcPoints(0.5, 0.48, 0.26, 0.3, -90, -450, 16), hint: 'Circle all around' },
      { pts: [[0.56, 0.62], [0.76, 0.84]], hint: 'Little tail out' },
    ],
  },
  {
    letter: 'R',
    lower: 'r',
    word: 'Rainbow',
    urduGloss: 'قوس قزح',
    visualKey: 'rainbow',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.32, 0.18], [0.32, 0.82]], hint: 'Line straight down' },
      { pts: [[0.32, 0.18], [0.54, 0.18], ...arcPoints(0.54, 0.34, 0.16, 0.16, -90, 90, 8), [0.32, 0.5]], hint: 'Top curve around' },
      { pts: [[0.48, 0.5], [0.71, 0.82]], hint: 'Kick leg down right' },
    ],
  },
  {
    letter: 'S',
    lower: 's',
    word: 'Sun',
    urduGloss: 'سورج',
    visualKey: 'sun',
    accentTone: 'ochre',
    strokes: [
      {
        pts: [
          ...arcPoints(0.5, 0.33, 0.19, 0.16, -25, -265, 9),
          ...arcPoints(0.5, 0.66, 0.2, 0.16, -90, 165, 9),
        ],
        hint: 'Curve left then right',
      },
    ],
  },
  {
    letter: 'T',
    lower: 't',
    word: 'Tree',
    urduGloss: 'درخت',
    visualKey: 'tree',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.5, 0.18], [0.5, 0.82]], hint: 'Trunk straight down' },
      { pts: [[0.25, 0.18], [0.75, 0.18]], hint: 'Top roof across' },
    ],
  },
  {
    letter: 'U',
    lower: 'u',
    word: 'Umbrella',
    urduGloss: 'چھتری',
    visualKey: 'umbrella',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.28, 0.18], [0.28, 0.6], ...arcPoints(0.5, 0.6, 0.22, 0.22, 180, 0, 10), [0.72, 0.18]], hint: 'Down, curve up' },
    ],
  },
  {
    letter: 'V',
    lower: 'v',
    word: 'Vase',
    urduGloss: 'گلدان',
    visualKey: 'vase',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.27, 0.18], [0.5, 0.82]], hint: 'Slant down to point' },
      { pts: [[0.5, 0.82], [0.73, 0.18]], hint: 'Slant back up' },
    ],
  },
  {
    letter: 'W',
    lower: 'w',
    word: 'Whale',
    urduGloss: 'وہیل',
    visualKey: 'whale',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.2, 0.18], [0.33, 0.82]], hint: 'Slant down first' },
      { pts: [[0.33, 0.82], [0.5, 0.42]], hint: 'Up to center peak' },
      { pts: [[0.5, 0.42], [0.67, 0.82]], hint: 'Down second valley' },
      { pts: [[0.67, 0.82], [0.8, 0.18]], hint: 'Up to top right' },
    ],
  },
  {
    letter: 'X',
    lower: 'x',
    word: 'Xylophone',
    urduGloss: 'زائلو فون',
    visualKey: 'xylophone',
    accentTone: 'ochre',
    strokes: [
      { pts: [[0.28, 0.18], [0.72, 0.82]], hint: 'Cross down right' },
      { pts: [[0.72, 0.18], [0.28, 0.82]], hint: 'Cross down left' },
    ],
  },
  {
    letter: 'Y',
    lower: 'y',
    word: 'Yarn',
    urduGloss: 'اون',
    visualKey: 'yarn',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.27, 0.18], [0.5, 0.5]], hint: 'Left branch in' },
      { pts: [[0.73, 0.18], [0.5, 0.5]], hint: 'Right branch in' },
      { pts: [[0.5, 0.5], [0.5, 0.82]], hint: 'Stem straight down' },
    ],
  },
  {
    letter: 'Z',
    lower: 'z',
    word: 'Zebra',
    urduGloss: 'زیبرا',
    visualKey: 'zebra',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.28, 0.2], [0.72, 0.2], [0.28, 0.8], [0.72, 0.8]], hint: 'Across, slant, across' },
    ],
  },
];

// ============================================================================
// 2. COMPLETE URDU HAROOF-E-TAHAJJI (38 LETTERS: ا..ی + آ + ے, NO دوچشمی ھ)
// ============================================================================

interface UrduAlphaSeed {
  idKey: string;
  symbol: string;
  word: string;
  englishGloss: string;
  transliteration: string;
  visualKey: string;
  accentTone: 'cedar' | 'sage' | 'cobalt' | 'ochre';
  strokes: Array<{ pts: PtTuple[]; hint: string; isDot?: boolean }>;
}

const URDU_ALPHA_SEEDS: UrduAlphaSeed[] = [
  {
    idKey: 'alif',
    symbol: 'ا',
    word: 'انار',
    englishGloss: 'Pomegranate',
    transliteration: 'Alif — Anaar',
    visualKey: 'pomegranate',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.52, 0.18], [0.5, 0.78]], hint: 'اوپر سے نیچے سیدھی لکیر (Top to bottom)' },
    ],
  },
  {
    idKey: 'alif-madda',
    symbol: 'آ',
    word: 'آم',
    englishGloss: 'Mango',
    transliteration: 'Alif Madda — Aam',
    visualKey: 'mango',
    accentTone: 'ochre',
    strokes: [
      { pts: [[0.52, 0.3], [0.5, 0.8]], hint: 'الف اوپر سے نیچے (Alif straight down)' },
      { pts: [[0.66, 0.2], [0.56, 0.24], [0.46, 0.18], [0.36, 0.23]], hint: 'اوپر مد بنائیں (Wave madd above)' },
    ],
  },
  {
    idKey: 'bay',
    symbol: 'ب',
    word: 'بلی',
    englishGloss: 'Cat',
    transliteration: 'Bay — Billi',
    visualKey: 'cat',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.76, 0.44], [0.72, 0.56], [0.52, 0.6], [0.3, 0.57], [0.24, 0.46]], hint: 'دائیں سے بائیں کشتی (Boat right to left)' },
      { pts: [[0.5, 0.72]], hint: 'نیچے ایک نقطہ (One dot below)', isDot: true },
    ],
  },
  {
    idKey: 'pay',
    symbol: 'پ',
    word: 'پتنگ',
    englishGloss: 'Kite',
    transliteration: 'Pay — Patang',
    visualKey: 'kite',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.76, 0.42], [0.72, 0.55], [0.52, 0.58], [0.3, 0.55], [0.24, 0.44]], hint: 'دائیں سے بائیں کشتی (Boat right to left)' },
      { pts: [[0.44, 0.69]], hint: 'پہلا نقطہ (First dot)', isDot: true },
      { pts: [[0.56, 0.69]], hint: 'دوسرا نقطہ (Second dot)', isDot: true },
      { pts: [[0.5, 0.78]], hint: 'تیسرا نقطہ (Bottom dot)', isDot: true },
    ],
  },
  {
    idKey: 'tay',
    symbol: 'ت',
    word: 'تتلی',
    englishGloss: 'Butterfly',
    transliteration: 'Tay — Titli',
    visualKey: 'butterfly',
    accentTone: 'ochre',
    strokes: [
      { pts: [[0.76, 0.48], [0.72, 0.6], [0.52, 0.64], [0.3, 0.61], [0.24, 0.5]], hint: 'دائیں سے بائیں کشتی (Boat right to left)' },
      { pts: [[0.55, 0.41]], hint: 'دائیں نقطہ (Right dot above)', isDot: true },
      { pts: [[0.45, 0.41]], hint: 'بائیں نقطہ (Left dot above)', isDot: true },
    ],
  },
  {
    idKey: 'ttay',
    symbol: 'ٹ',
    word: 'ٹماٹر',
    englishGloss: 'Tomato',
    transliteration: 'Ttay — Tamaatar',
    visualKey: 'tomato',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.76, 0.5], [0.72, 0.63], [0.52, 0.67], [0.3, 0.64], [0.24, 0.52]], hint: 'دائیں سے بائیں کشتی (Boat right to left)' },
      { pts: [[0.51, 0.25], [0.51, 0.43], [0.58, 0.4], [0.52, 0.35], [0.46, 0.42]], hint: 'اوپر چھوٹی طوئے (Small toay above)' },
    ],
  },
  {
    idKey: 'say',
    symbol: 'ث',
    word: 'ثمر',
    englishGloss: 'Fruit',
    transliteration: 'Say — Samar',
    visualKey: 'grapes',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.76, 0.5], [0.72, 0.63], [0.52, 0.67], [0.3, 0.64], [0.24, 0.52]], hint: 'دائیں سے بائیں کشتی (Boat right to left)' },
      { pts: [[0.56, 0.42]], hint: 'دائیں نقطہ (Right dot)', isDot: true },
      { pts: [[0.44, 0.42]], hint: 'بائیں نقطہ (Left dot)', isDot: true },
      { pts: [[0.5, 0.32]], hint: 'اوپر کا نقطہ (Top dot)', isDot: true },
    ],
  },
  {
    idKey: 'jeem',
    symbol: 'ج',
    word: 'جگ',
    englishGloss: 'Jug',
    transliteration: 'Jeem — Jug',
    visualKey: 'jug',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.36, 0.34], [0.64, 0.34], [0.42, 0.48], [0.32, 0.62], [0.44, 0.77], [0.66, 0.76]], hint: 'اوپر سے سر اور گول پیٹ (Head & belly)' },
      { pts: [[0.5, 0.58]], hint: 'اندر ایک نقطہ (One dot inside)', isDot: true },
    ],
  },
  {
    idKey: 'chay',
    symbol: 'چ',
    word: 'چاند',
    englishGloss: 'Moon',
    transliteration: 'Chay — Chaand',
    visualKey: 'moon',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.36, 0.33], [0.64, 0.33], [0.42, 0.47], [0.32, 0.62], [0.44, 0.77], [0.66, 0.76]], hint: 'اوپر سے سر اور گول پیٹ (Head & belly)' },
      { pts: [[0.55, 0.56]], hint: 'پہلا نقطہ (Dot 1)', isDot: true },
      { pts: [[0.45, 0.56]], hint: 'دوسرا نقطہ (Dot 2)', isDot: true },
      { pts: [[0.5, 0.65]], hint: 'تیسرا نقطہ (Dot 3)', isDot: true },
    ],
  },
  {
    idKey: 'hay',
    symbol: 'ح',
    word: 'حلوہ',
    englishGloss: 'Sweet',
    transliteration: 'Hay — Halwa',
    visualKey: 'cake',
    accentTone: 'ochre',
    strokes: [
      { pts: [[0.36, 0.34], [0.64, 0.34], [0.42, 0.48], [0.32, 0.63], [0.45, 0.77], [0.66, 0.76]], hint: 'بغیر نقطے کے گولائی (Smooth curve, no dots)' },
    ],
  },
  {
    idKey: 'khay',
    symbol: 'خ',
    word: 'خرگوش',
    englishGloss: 'Rabbit',
    transliteration: 'Khay — Khargosh',
    visualKey: 'rabbit',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.36, 0.36], [0.64, 0.36], [0.42, 0.5], [0.32, 0.64], [0.45, 0.78], [0.66, 0.77]], hint: 'سر اور گول پیٹ (Head & curve)' },
      { pts: [[0.52, 0.22]], hint: 'اوپر ایک نقطہ (One dot above)', isDot: true },
    ],
  },
  {
    idKey: 'daal',
    symbol: 'د',
    word: 'درخت',
    englishGloss: 'Tree',
    transliteration: 'Daal — Darakht',
    visualKey: 'tree',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.46, 0.34], [0.62, 0.44], [0.62, 0.6], [0.42, 0.68]], hint: 'دائیں موڑ کر نیچے (Curve right then down)' },
    ],
  },
  {
    idKey: 'ddaal',
    symbol: 'ڈ',
    word: 'ڈھول',
    englishGloss: 'Drum',
    transliteration: 'Ddaal — Dhol',
    visualKey: 'drum',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.46, 0.42], [0.62, 0.52], [0.62, 0.66], [0.42, 0.74]], hint: 'دال کی شکل بنائیں (Curve like Daal)' },
      { pts: [[0.52, 0.22], [0.52, 0.38], [0.59, 0.35], [0.52, 0.31], [0.47, 0.37]], hint: 'اوپر چھوٹی طوئے (Small toay above)' },
    ],
  },
  {
    idKey: 'zaal',
    symbol: 'ذ',
    word: 'کاغذ',
    englishGloss: 'Paper Sheet',
    transliteration: 'Zaal — Kaaghaz',
    visualKey: 'paper',
    accentTone: 'ochre',
    strokes: [
      { pts: [[0.46, 0.38], [0.62, 0.48], [0.62, 0.64], [0.42, 0.72]], hint: 'دال کی شکل بنائیں (Curve like Daal)' },
      { pts: [[0.54, 0.26]], hint: 'اوپر ایک نقطہ (One dot above)', isDot: true },
    ],
  },
  {
    idKey: 'ray',
    symbol: 'ر',
    word: 'ریل گاڑی',
    englishGloss: 'Train',
    transliteration: 'Ray — Rail',
    visualKey: 'train',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.58, 0.36], [0.56, 0.58], [0.4, 0.72]], hint: 'نیچے پھسل کر بائیں (Slide down and left)' },
    ],
  },
  {
    idKey: 'rray',
    symbol: 'ڑ',
    word: 'پہاڑ',
    englishGloss: 'Mountain',
    transliteration: 'Rray — Pahaar',
    visualKey: 'mountain',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.58, 0.42], [0.56, 0.62], [0.4, 0.76]], hint: 'رے کی طرح نیچے (Slide down like Ray)' },
      { pts: [[0.54, 0.22], [0.54, 0.38], [0.6, 0.35], [0.54, 0.31], [0.48, 0.37]], hint: 'اوپر چھوٹی طوئے (Small toay above)' },
    ],
  },
  {
    idKey: 'zay',
    symbol: 'ز',
    word: 'زرافہ',
    englishGloss: 'Giraffe',
    transliteration: 'Zay — Zaraafa',
    visualKey: 'giraffe',
    accentTone: 'ochre',
    strokes: [
      { pts: [[0.58, 0.4], [0.56, 0.6], [0.4, 0.74]], hint: 'نیچے پھسل کر بائیں (Slide down left)' },
      { pts: [[0.54, 0.28]], hint: 'اوپر ایک نقطہ (One dot above)', isDot: true },
    ],
  },
  {
    idKey: 'zhay',
    symbol: 'ژ',
    word: 'ژالہ باری',
    englishGloss: 'Hail Cloud',
    transliteration: 'Zhay — Zhaala Baari',
    visualKey: 'cloud',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.58, 0.46], [0.56, 0.64], [0.4, 0.78]], hint: 'نیچے پھسل کر بائیں (Slide down left)' },
      { pts: [[0.48, 0.35]], hint: 'پہلا نقطہ (Left dot)', isDot: true },
      { pts: [[0.6, 0.35]], hint: 'دوسرا نقطہ (Right dot)', isDot: true },
      { pts: [[0.54, 0.26]], hint: 'اوپر کا نقطہ (Top dot)', isDot: true },
    ],
  },
  {
    idKey: 'seen',
    symbol: 'س',
    word: 'سورج',
    englishGloss: 'Sun',
    transliteration: 'Seen — Sooraj',
    visualKey: 'sun',
    accentTone: 'ochre',
    strokes: [
      { pts: [[0.76, 0.44], [0.7, 0.52], [0.64, 0.44], [0.57, 0.53], [0.48, 0.46], [0.46, 0.68], [0.32, 0.74], [0.22, 0.6], [0.24, 0.48]], hint: 'دو دندانے اور گول پیالہ (Two teeth & bowl)' },
    ],
  },
  {
    idKey: 'sheen',
    symbol: 'ش',
    word: 'شیر',
    englishGloss: 'Lion',
    transliteration: 'Sheen — Sher',
    visualKey: 'lion',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.76, 0.46], [0.7, 0.54], [0.64, 0.46], [0.57, 0.55], [0.48, 0.48], [0.46, 0.7], [0.32, 0.75], [0.22, 0.62], [0.24, 0.5]], hint: 'دندانے اور گول پیالہ (Teeth & bowl)' },
      { pts: [[0.68, 0.34]], hint: 'دائیں نقطہ (Dot 1)', isDot: true },
      { pts: [[0.56, 0.34]], hint: 'بائیں نقطہ (Dot 2)', isDot: true },
      { pts: [[0.62, 0.25]], hint: 'اوپر کا نقطہ (Top dot)', isDot: true },
    ],
  },
  {
    idKey: 'suaad',
    symbol: 'ص',
    word: 'صابن',
    englishGloss: 'Soap',
    transliteration: 'Suaad — Saaban',
    visualKey: 'soap',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.56, 0.52], [0.74, 0.42], [0.8, 0.52], [0.62, 0.58], [0.5, 0.5], [0.46, 0.72], [0.3, 0.76], [0.22, 0.6], [0.26, 0.48]], hint: 'آنکھ بنا کر گول پیالہ (Loop eye & deep bowl)' },
    ],
  },
  {
    idKey: 'zuaad',
    symbol: 'ض',
    word: 'حوض',
    englishGloss: 'Garden Pond',
    transliteration: 'Zuaad — Hauz',
    visualKey: 'pond',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.56, 0.54], [0.74, 0.44], [0.8, 0.54], [0.62, 0.6], [0.5, 0.52], [0.46, 0.74], [0.3, 0.78], [0.22, 0.62], [0.26, 0.5]], hint: 'صاد کی طرح گول پیالہ (Loop & bowl)' },
      { pts: [[0.66, 0.32]], hint: 'اوپر ایک نقطہ (One dot above)', isDot: true },
    ],
  },
  {
    idKey: 'toay',
    symbol: 'ط',
    word: 'طوطا',
    englishGloss: 'Parrot',
    transliteration: 'Toay — Tota',
    visualKey: 'parrot',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.48, 0.2], [0.48, 0.68]], hint: 'اوپر سے نیچے ڈنڈا (Tall stem down)' },
      { pts: [[0.48, 0.64], [0.64, 0.48], [0.72, 0.58], [0.56, 0.7], [0.36, 0.7]], hint: 'دائیں گول لوپ (Curved belly loop)' },
    ],
  },
  {
    idKey: 'zoay',
    symbol: 'ظ',
    word: 'ظروف',
    englishGloss: 'Pottery Cup',
    transliteration: 'Zoay — Zuroof',
    visualKey: 'cup',
    accentTone: 'ochre',
    strokes: [
      { pts: [[0.48, 0.22], [0.48, 0.7]], hint: 'اوپر سے نیچے ڈنڈا (Tall stem down)' },
      { pts: [[0.48, 0.66], [0.64, 0.5], [0.72, 0.6], [0.56, 0.72], [0.36, 0.72]], hint: 'دائیں گول لوپ (Curved belly loop)' },
      { pts: [[0.64, 0.36]], hint: 'اوپر ایک نقطہ (One dot above)', isDot: true },
    ],
  },
  {
    idKey: 'ain',
    symbol: 'ع',
    word: 'عینک',
    englishGloss: 'Glasses',
    transliteration: 'Ain — Ainak',
    visualKey: 'glasses',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.58, 0.28], [0.44, 0.32], [0.46, 0.44], [0.62, 0.44], [0.38, 0.58], [0.42, 0.76], [0.66, 0.78]], hint: 'چھوٹا سر اور بڑا گول پیٹ (Small top C, big bottom C)' },
    ],
  },
  {
    idKey: 'ghain',
    symbol: 'غ',
    word: 'غبارہ',
    englishGloss: 'Balloon',
    transliteration: 'Ghain — Ghubaara',
    visualKey: 'balloon',
    accentTone: 'cedar',
    strokes: [
      { pts: [[0.58, 0.32], [0.44, 0.36], [0.46, 0.48], [0.62, 0.48], [0.38, 0.6], [0.42, 0.78], [0.66, 0.8]], hint: 'عین کی شکل بنائیں (Small C then big C)' },
      { pts: [[0.52, 0.2]], hint: 'اوپر ایک نقطہ (One dot above)', isDot: true },
    ],
  },
  {
    idKey: 'fay',
    symbol: 'ف',
    word: 'فوارہ',
    englishGloss: 'Fountain',
    transliteration: 'Fay — Fawaara',
    visualKey: 'rain',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.7, 0.44], [0.76, 0.38], [0.72, 0.5], [0.68, 0.62], [0.46, 0.64], [0.24, 0.56], [0.24, 0.46]], hint: 'گول سر اور لمبی کشتی (Loop head & wide boat)' },
      { pts: [[0.72, 0.28]], hint: 'اوپر ایک نقطہ (One dot above)', isDot: true },
    ],
  },
  {
    idKey: 'qaaf',
    symbol: 'ق',
    word: 'قلم',
    englishGloss: 'Pen',
    transliteration: 'Qaaf — Qalam',
    visualKey: 'pen',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.64, 0.42], [0.7, 0.36], [0.68, 0.52], [0.62, 0.72], [0.44, 0.78], [0.28, 0.66], [0.28, 0.48]], hint: 'گول سر اور گہرا پیالہ (Loop head & deep bowl)' },
      { pts: [[0.6, 0.26]], hint: 'بائیں نقطہ (Left dot)', isDot: true },
      { pts: [[0.7, 0.26]], hint: 'دائیں نقطہ (Right dot)', isDot: true },
    ],
  },
  {
    idKey: 'kaaf',
    symbol: 'ک',
    word: 'کتاب',
    englishGloss: 'Book',
    transliteration: 'Kaaf — Kitaab',
    visualKey: 'book',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.72, 0.28], [0.7, 0.58], [0.48, 0.66], [0.26, 0.58]], hint: 'نیچے آ کر بائیں موڑیں (Down then curve left)' },
      { pts: [[0.78, 0.16], [0.64, 0.3]], hint: 'اوپر ترچھا کش (Top diagonal mark)' },
    ],
  },
  {
    idKey: 'gaaf',
    symbol: 'گ',
    word: 'گائے',
    englishGloss: 'Cow',
    transliteration: 'Gaaf — Gaaye',
    visualKey: 'cow',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.72, 0.3], [0.7, 0.6], [0.48, 0.68], [0.26, 0.6]], hint: 'کاف کی طرح نیچے اور بائیں (Down then curve left)' },
      { pts: [[0.78, 0.2], [0.64, 0.32]], hint: 'پہلا کش (First diagonal mark)' },
      { pts: [[0.78, 0.12], [0.64, 0.24]], hint: 'دوسرا کش (Second diagonal mark)' },
    ],
  },
  {
    idKey: 'laam',
    symbol: 'ل',
    word: 'لیموں',
    englishGloss: 'Lemon',
    transliteration: 'Laam — Leemoo',
    visualKey: 'orange',
    accentTone: 'ochre',
    strokes: [
      { pts: [[0.64, 0.2], [0.62, 0.64], [0.48, 0.78], [0.32, 0.72], [0.3, 0.54]], hint: 'لمبی لکیر نیچے اور پیالہ (Tall stem & cup)' },
    ],
  },
  {
    idKey: 'meem',
    symbol: 'م',
    word: 'مچھلی',
    englishGloss: 'Fish',
    transliteration: 'Meem — Machli',
    visualKey: 'fish',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.56, 0.36], [0.64, 0.44], [0.54, 0.48], [0.42, 0.5], [0.38, 0.78]], hint: 'چھوٹا سر اور نیچے لکیر (Small head & stem down)' },
    ],
  },
  {
    idKey: 'noon',
    symbol: 'ن',
    word: 'ناریل',
    englishGloss: 'Coconut',
    transliteration: 'Noon — Naariyal',
    visualKey: 'leaf',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.68, 0.42], [0.64, 0.68], [0.48, 0.76], [0.32, 0.66], [0.3, 0.44]], hint: 'گہرا گول پیالہ (Deep round bowl)' },
      { pts: [[0.5, 0.48]], hint: 'درمیان میں نقطہ (Dot in center)', isDot: true },
    ],
  },
  {
    idKey: 'wao',
    symbol: 'و',
    word: 'ورق',
    englishGloss: 'Leaf Page',
    transliteration: 'Wao — Waraq',
    visualKey: 'book',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.56, 0.44], [0.62, 0.36], [0.52, 0.34], [0.48, 0.44], [0.58, 0.48], [0.54, 0.64], [0.38, 0.74]], hint: 'گول سر اور نیچے دم (Loop head & tail)' },
    ],
  },
  {
    idKey: 'gol-hay',
    symbol: 'ہ',
    word: 'ہاتھی',
    englishGloss: 'Elephant',
    transliteration: 'Hay — Haathi',
    visualKey: 'elephant',
    accentTone: 'cobalt',
    strokes: [
      { pts: [[0.52, 0.34], [0.64, 0.46], [0.56, 0.62], [0.4, 0.6], [0.38, 0.44], [0.52, 0.34]], hint: 'گول دائرہ بنائیں (Round teardrop loop)' },
    ],
  },
  {
    idKey: 'hamza',
    symbol: 'ء',
    word: 'چائے',
    englishGloss: 'Tea Cup',
    transliteration: 'Hamza — Chaaye',
    visualKey: 'cup',
    accentTone: 'ochre',
    strokes: [
      { pts: [[0.58, 0.34], [0.44, 0.4], [0.46, 0.52], [0.62, 0.5], [0.4, 0.62]], hint: 'چھوٹی عین اور نیچے لکیر (Small curve & tail)' },
    ],
  },
  {
    idKey: 'choti-yay',
    symbol: 'ی',
    word: 'یکہ',
    englishGloss: 'Starlight',
    transliteration: 'Choti Yay — Yaka',
    visualKey: 'star',
    accentTone: 'ochre',
    strokes: [
      { pts: [[0.62, 0.32], [0.52, 0.4], [0.62, 0.52], [0.54, 0.72], [0.34, 0.72], [0.28, 0.56]], hint: 'بطخ کی گردن اور گول پیالہ (Curved neck & bowl)' },
    ],
  },
  {
    idKey: 'bari-yay',
    symbol: 'ے',
    word: 'پودے',
    englishGloss: 'Plants',
    transliteration: 'Bari Yay — Pauday',
    visualKey: 'flower',
    accentTone: 'sage',
    strokes: [
      { pts: [[0.34, 0.42], [0.26, 0.54], [0.36, 0.62], [0.74, 0.62]], hint: 'بائیں موڑ کر لمبی سیدھی لکیر (Hook left then glide right)' },
    ],
  },
];

// ============================================================================
// 3. COUNTING 1 - 10 (ENGLISH & URDU) WITH TRACE PATHS
// ============================================================================

interface NumberSeed {
  value: number;
  enSymbol: string;
  urSymbol: string;
  enLabel: string;
  urLabel: string;
  urTranslit: string;
  visualKey: string;
  accentTone: 'cedar' | 'sage' | 'cobalt' | 'ochre';
  enStrokes: Array<{ pts: PtTuple[]; hint: string }>;
  urStrokes: Array<{ pts: PtTuple[]; hint: string }>;
}

const NUMBER_SEEDS: NumberSeed[] = [
  {
    value: 1,
    enSymbol: '1',
    urSymbol: '۱',
    enLabel: 'One',
    urLabel: 'ایک',
    urTranslit: 'Aik',
    visualKey: 'apple',
    accentTone: 'cedar',
    enStrokes: [{ pts: [[0.44, 0.26], [0.52, 0.18], [0.52, 0.82]], hint: 'Straight down' }],
    urStrokes: [{ pts: [[0.52, 0.18], [0.5, 0.8]], hint: 'سیدھا نیچے (Straight down)' }],
  },
  {
    value: 2,
    enSymbol: '2',
    urSymbol: '۲',
    enLabel: 'Two',
    urLabel: 'دو',
    urTranslit: 'Do',
    visualKey: 'duck',
    accentTone: 'cobalt',
    enStrokes: [
      { pts: [...arcPoints(0.5, 0.33, 0.19, 0.16, -165, 30, 8), [0.3, 0.8], [0.72, 0.8]], hint: 'Curve down and across' },
    ],
    urStrokes: [
      { pts: [[0.64, 0.24], [0.52, 0.36], [0.46, 0.28], [0.46, 0.8]], hint: 'اوپر موڑ کر نیچے (Hook top & down)' },
    ],
  },
  {
    value: 3,
    enSymbol: '3',
    urSymbol: '۳',
    enLabel: 'Three',
    urLabel: 'تین',
    urTranslit: 'Teen',
    visualKey: 'star',
    accentTone: 'ochre',
    enStrokes: [
      {
        pts: [
          ...arcPoints(0.48, 0.34, 0.19, 0.16, -135, 90, 8),
          ...arcPoints(0.48, 0.66, 0.2, 0.16, -90, 145, 8),
        ],
        hint: 'Two curved bumps',
      },
    ],
    urStrokes: [
      { pts: [[0.68, 0.26], [0.6, 0.36], [0.52, 0.28], [0.44, 0.38], [0.42, 0.8]], hint: 'دو دندانے اور نیچے (Two waves & down)' },
    ],
  },
  {
    value: 4,
    enSymbol: '4',
    urSymbol: '۴',
    enLabel: 'Four',
    urLabel: 'چار',
    urTranslit: 'Chaar',
    visualKey: 'leaf',
    accentTone: 'sage',
    enStrokes: [
      { pts: [[0.58, 0.18], [0.28, 0.62], [0.72, 0.62]], hint: 'Slant down then across' },
      { pts: [[0.58, 0.18], [0.58, 0.82]], hint: 'Straight line down' },
    ],
    urStrokes: [
      { pts: [[0.62, 0.22], [0.38, 0.36], [0.58, 0.48], [0.38, 0.64], [0.56, 0.8]], hint: 'زگ زیگ نیچے (Curved zig-zag down)' },
    ],
  },
  {
    value: 5,
    enSymbol: '5',
    urSymbol: '۵',
    enLabel: 'Five',
    urLabel: 'پانچ',
    urTranslit: 'Paanch',
    visualKey: 'orange',
    accentTone: 'cedar',
    enStrokes: [
      { pts: [[0.34, 0.2], [0.34, 0.48], ...arcPoints(0.5, 0.64, 0.2, 0.18, -110, 155, 10)], hint: 'Down and round belly' },
      { pts: [[0.34, 0.2], [0.68, 0.2]], hint: 'Top hat across' },
    ],
    urStrokes: [
      { pts: [[0.5, 0.22], [0.32, 0.56], [0.46, 0.78], [0.68, 0.56], [0.5, 0.22]], hint: 'دل کی طرح گولائی (Heart-like loop)' },
    ],
  },
  {
    value: 6,
    enSymbol: '6',
    urSymbol: '۶',
    enLabel: 'Six',
    urLabel: 'چھ',
    urTranslit: 'Chay',
    visualKey: 'ball',
    accentTone: 'cobalt',
    enStrokes: [
      { pts: [[0.62, 0.2], [0.38, 0.42], [0.32, 0.64], ...arcPoints(0.5, 0.65, 0.18, 0.17, 180, -180, 12)], hint: 'Curve down and loop' },
    ],
    urStrokes: [
      { pts: [[0.36, 0.28], [0.52, 0.36], [0.6, 0.28], [0.6, 0.8]], hint: 'بائیں سے موڑ کر نیچے (Hook left & down)' },
    ],
  },
  {
    value: 7,
    enSymbol: '7',
    urSymbol: '۷',
    enLabel: 'Seven',
    urLabel: 'سات',
    urTranslit: 'Saat',
    visualKey: 'kite',
    accentTone: 'ochre',
    enStrokes: [
      { pts: [[0.28, 0.2], [0.72, 0.2], [0.42, 0.82]], hint: 'Across right then slant down' },
    ],
    urStrokes: [
      { pts: [[0.3, 0.22], [0.5, 0.78], [0.7, 0.22]], hint: 'نیچے آ کر اوپر (V shape down & up)' },
    ],
  },
  {
    value: 8,
    enSymbol: '8',
    urSymbol: '۸',
    enLabel: 'Eight',
    urLabel: 'آٹھ',
    urTranslit: 'Aath',
    visualKey: 'fish',
    accentTone: 'sage',
    enStrokes: [
      {
        pts: [
          ...arcPoints(0.5, 0.34, 0.17, 0.15, -90, 270, 10),
          ...arcPoints(0.5, 0.66, 0.2, 0.16, -90, 270, 10),
        ],
        hint: 'Top circle then bottom circle',
      },
    ],
    urStrokes: [
      { pts: [[0.3, 0.78], [0.5, 0.22], [0.7, 0.78]], hint: 'اوپر چڑھ کر نیچے (Mountain peak)' },
    ],
  },
  {
    value: 9,
    enSymbol: '9',
    urSymbol: '۹',
    enLabel: 'Nine',
    urLabel: 'نو',
    urTranslit: 'Nau',
    visualKey: 'pear',
    accentTone: 'cedar',
    enStrokes: [
      { pts: [...arcPoints(0.48, 0.36, 0.18, 0.17, 0, -360, 12), [0.66, 0.36], [0.54, 0.82]], hint: 'Circle top then line down' },
    ],
    urStrokes: [
      { pts: [...arcPoints(0.5, 0.34, 0.14, 0.13, 0, -360, 10), [0.64, 0.34], [0.54, 0.8]], hint: 'اوپر گول سر اور نیچے لکیر (Round top & down)' },
    ],
  },
  {
    value: 10,
    enSymbol: '10',
    urSymbol: '۱۰',
    enLabel: 'Ten',
    urLabel: 'دس',
    urTranslit: 'Das',
    visualKey: 'sun',
    accentTone: 'cobalt',
    enStrokes: [
      { pts: [[0.28, 0.24], [0.32, 0.18], [0.32, 0.82]], hint: 'Draw 1 straight down' },
      { pts: arcPoints(0.64, 0.5, 0.18, 0.32, -90, -450, 14), hint: 'Draw 0 circle around' },
    ],
    urStrokes: [
      { pts: [[0.38, 0.2], [0.38, 0.8]], hint: 'پہلے ۱ سیدھا نیچے (Draw 1 down)' },
      { pts: [[0.64, 0.52]], hint: 'ساتھ صفر کا نقطہ (Zero dot)', },
    ],
  },
];

// ============================================================================
// BUILD FINAL SEED ARRAYS
// ============================================================================

const builtItems: LearningItem[] = [];
const builtTraces: TracePath[] = [];

// English A-Z
ENGLISH_ALPHA_SEEDS.forEach((entry, idx) => {
  const id = `en-alpha-${entry.letter.toLowerCase()}`;
  builtItems.push({
    id,
    language: 'en',
    moduleType: 'alphabet',
    symbol: entry.letter,
    secondarySymbol: entry.lower,
    label: entry.word,
    bilingualGloss: entry.urduGloss,
    transliteration: `${entry.letter} is for ${entry.word}`,
    phonicsPrompt: `${entry.letter}. ${entry.word}.`,
    visualKey: entry.visualKey,
    audioAssetPath: `assets/audio/en/alpha_${entry.letter.toLowerCase()}.mp3`,
    accentTone: entry.accentTone,
    sortOrder: idx + 1,
    isActive: true,
    updatedAt: SEED_TIME,
  });

  builtTraces.push({
    id: `trace-${id}`,
    learningItemId: id,
    language: 'en',
    guideText: entry.letter,
    fontFamily: 'Outfit, sans-serif',
    guideScale: 1.0,
    canvasAspect: 'square',
    curveMode: 'catmull-rom',
    strokes: entry.strokes.map((s, sIdx) =>
      makeStroke(`${id}-s${sIdx}`, sIdx, s.pts, s.hint, Boolean(s.isDot))
    ),
    updatedAt: SEED_TIME,
  });
});

// Core Urdu Haroof (20 letters)
URDU_ALPHA_SEEDS.forEach((entry, idx) => {
  const id = `ur-alpha-${entry.idKey}`;
  builtItems.push({
    id,
    language: 'ur',
    moduleType: 'alphabet',
    symbol: entry.symbol,
    label: entry.word,
    bilingualGloss: entry.englishGloss,
    transliteration: entry.transliteration,
    phonicsPrompt: `${entry.symbol}، ${entry.word}`,
    visualKey: entry.visualKey,
    audioAssetPath: `assets/audio/ur/alpha_${entry.idKey}.mp3`,
    fontFamilyOverride: "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif",
    accentTone: entry.accentTone,
    sortOrder: idx + 1,
    isActive: true,
    updatedAt: SEED_TIME,
  });

  builtTraces.push({
    id: `trace-${id}`,
    learningItemId: id,
    language: 'ur',
    guideText: entry.symbol,
    fontFamily: "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif",
    guideScale: 1.0,
    canvasAspect: 'square',
    curveMode: 'catmull-rom',
    strokes: entry.strokes.map((s, sIdx) =>
      makeStroke(`${id}-s${sIdx}`, sIdx, s.pts, s.hint, Boolean(s.isDot))
    ),
    updatedAt: SEED_TIME,
  });
});

// English & Urdu Counting 1-10
NUMBER_SEEDS.forEach((num) => {
  const enId = `en-count-${num.value}`;
  builtItems.push({
    id: enId,
    language: 'en',
    moduleType: 'counting',
    symbol: num.enSymbol,
    secondarySymbol: num.urSymbol,
    label: num.enLabel,
    bilingualGloss: num.urLabel,
    transliteration: `${num.enSymbol} — ${num.enLabel}`,
    phonicsPrompt: `${num.enLabel}`,
    numericValue: num.value,
    visualKey: num.visualKey,
    audioAssetPath: `assets/audio/en/num_${num.value}.mp3`,
    accentTone: num.accentTone,
    sortOrder: num.value,
    isActive: true,
    updatedAt: SEED_TIME,
  });

  builtTraces.push({
    id: `trace-${enId}`,
    learningItemId: enId,
    language: 'en',
    guideText: num.enSymbol,
    fontFamily: 'Outfit, sans-serif',
    guideScale: 1.0,
    canvasAspect: 'square',
    curveMode: 'catmull-rom',
    strokes: num.enStrokes.map((s, sIdx) =>
      makeStroke(`${enId}-s${sIdx}`, sIdx, s.pts, s.hint, false)
    ),
    updatedAt: SEED_TIME,
  });

  const urId = `ur-count-${num.value}`;
  builtItems.push({
    id: urId,
    language: 'ur',
    moduleType: 'counting',
    symbol: num.urSymbol,
    secondarySymbol: num.enSymbol,
    label: num.urLabel,
    bilingualGloss: num.enLabel,
    transliteration: `${num.urTranslit} (${num.enLabel})`,
    phonicsPrompt: `${num.urLabel}`,
    numericValue: num.value,
    visualKey: num.visualKey,
    audioAssetPath: `assets/audio/ur/num_${num.value}.mp3`,
    fontFamilyOverride: "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif",
    accentTone: num.accentTone,
    sortOrder: num.value,
    isActive: true,
    updatedAt: SEED_TIME,
  });

  builtTraces.push({
    id: `trace-${urId}`,
    learningItemId: urId,
    language: 'ur',
    guideText: num.urSymbol,
    fontFamily: "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif",
    guideScale: 1.0,
    canvasAspect: 'square',
    curveMode: 'catmull-rom',
    strokes: num.urStrokes.map((s, sIdx) =>
      makeStroke(
        `${urId}-s${sIdx}`,
        sIdx,
        s.pts,
        s.hint,
        num.value === 10 && sIdx === 1
      )
    ),
    updatedAt: SEED_TIME,
  });
});

// ============================================================================
// 4. EXPANDED CONCRETE MULTI-WORD PHONICS DECK (ENGLISH A-Z & 38 URDU HAROOF)
// ============================================================================

function defaultWordStrokes(
  language: 'en' | 'ur',
  letters: string[]
): Array<{ pts: PtTuple[]; hint: string; isDot?: boolean }> {
  if (language === 'ur') {
    return [
      {
        pts: [[0.76, 0.48], [0.58, 0.54], [0.4, 0.52], [0.24, 0.58]],
        hint: `دائیں سے بائیں "${letters.join(' + ')}" لکھیں (Trace right to left)`,
      },
    ];
  }
  const count = Math.max(2, Math.min(5, letters.length));
  return letters.slice(0, count).map((ch, idx) => {
    const xStart = 0.16 + (idx * 0.68) / count;
    const xEnd = xStart + 0.55 / count;
    return {
      pts: [
        [Number(xStart.toFixed(2)), 0.38],
        [Number(((xStart + xEnd) / 2).toFixed(2)), 0.64],
        [Number(xEnd.toFixed(2)), 0.38],
      ],
      hint: `Trace letter ${ch}`,
    };
  });
}

MULTI_WORD_SEEDS.forEach((w, idx) => {
  const strokeList = w.strokes ?? defaultWordStrokes(w.language, w.letterBreakdown);
  builtItems.push({
    id: w.id,
    language: w.language,
    moduleType: 'word',
    symbol: w.symbol,
    label: w.label,
    bilingualGloss: w.bilingualGloss,
    transliteration: w.transliteration,
    phonicsPrompt: w.label,
    themeCategory: w.themeCategory,
    linkedLetter: w.linkedLetter,
    letterBreakdown: w.letterBreakdown,
    visualKey: w.visualKey,
    fontFamilyOverride:
      w.language === 'ur' ? "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif" : undefined,
    accentTone: w.accentTone,
    sortOrder: idx + 1,
    isActive: true,
    updatedAt: SEED_TIME,
  });

  builtTraces.push({
    id: `trace-${w.id}`,
    learningItemId: w.id,
    language: w.language,
    guideText: w.symbol,
    fontFamily:
      w.language === 'ur'
        ? "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif"
        : 'Outfit, sans-serif',
    guideScale: w.language === 'ur' ? 0.92 : w.symbol.length > 5 ? 0.66 : 0.82,
    canvasAspect: 'wide',
    curveMode: 'catmull-rom',
    strokes: strokeList.map((s, sIdx) =>
      makeStroke(`${w.id}-s${sIdx}`, sIdx, s.pts, s.hint, Boolean(s.isDot))
    ),
    updatedAt: SEED_TIME,
  });
});

export const SEED_LEARNING_ITEMS: LearningItem[] = builtItems;
export const SEED_TRACE_PATHS: TracePath[] = builtTraces;
