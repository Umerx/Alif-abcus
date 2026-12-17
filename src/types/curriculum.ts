export type LanguageCode = 'en' | 'ur';

export type DisplayLanguageMode = 'en' | 'ur' | 'bilingual';

export type ModuleType = 'alphabet' | 'word' | 'counting';

export type WordThemeCategory = 'animals' | 'fruits' | 'nature' | 'home';

export type ChildView = 'home' | 'learn' | 'trace' | 'count';

export type KidTemplateId = 'tiles' | 'storybook' | 'toddler';

export type TracingStage = 'track' | 'corridor' | 'freehand';

export type StrokeWidthPreset = 'thin' | 'medium' | 'bold';

export type CanvasAspectMode = 'square' | 'wide';

export type TraceCurveMode = 'catmull-rom' | 'linear';

export type ThemeId =
  | 'montessori-wood'
  | 'low-glare-night'
  | 'meadow-sky'
  | 'high-contrast';

export interface NormalizedPoint {
  x: number; // 0..1 relative to square trace canvas
  y: number; // 0..1 relative to square trace canvas
}

export interface TraceStroke {
  id: string;
  strokeIndex: number; // 0-based writing order
  points: NormalizedPoint[];
  directionHint?: string;
  isDot?: boolean; // True for Urdu nuqtas and English i/j dots
}

export interface TracePath {
  id: string;
  learningItemId: string;
  language: LanguageCode;
  guideText: string;
  fontFamily: string;
  guideScale: number; // 0.5..1.4 multiplier for background guide
  canvasAspect?: CanvasAspectMode; // 'square' for single symbols, 'wide' for multi-letter words
  curveMode?: TraceCurveMode; // 'catmull-rom' (default smooth spline) or 'linear'
  strokes: TraceStroke[];
  updatedAt: string;
}

export interface LearningItem {
  id: string;
  language: LanguageCode;
  moduleType: ModuleType;
  symbol: string; // e.g. "A", "ا", "5"
  secondarySymbol?: string; // e.g. "a", "۵"
  label: string; // e.g. "Apple", "انار", "Five"
  bilingualGloss?: string; // e.g. "Pomegranate" for Urdu items or "سیب" for English
  transliteration?: string; // e.g. "Alif — Anaar"
  phonicsPrompt: string; // Spoken text for Web Speech fallback
  themeCategory?: WordThemeCategory; // Everyday theme for Early Words
  linkedLetter?: string; // Starting or featured letter for dynamic Alphabet -> Word filtering
  letterBreakdown?: string[]; // Ordered constituent letters for word decomposition
  numericValue?: number; // 1..10 for counting items
  visualKey: string; // Maps to built-in Montessori illustration SVG
  customImageDataUrl?: string; // Optional user-uploaded image data URL
  audioAssetPath?: string; // Optional static/asset path reference for Flutter/Web
  customAudioDataUrl?: string; // Optional user-uploaded offline audio data URL
  fontFamilyOverride?: string; // e.g. "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif"
  accentTone?: 'cedar' | 'sage' | 'cobalt' | 'ochre';
  sortOrder: number;
  isActive: boolean;
  updatedAt: string;
}

export interface AppSettings {
  id: 'singleton';
  adminPin: string;
  preferredLanguage: DisplayLanguageMode;
  soundEnabled: boolean;
  guideOpacity: number; // 0.15..0.55
  handedness: 'right' | 'left';
  tracingStage?: TracingStage;
  strokeWidthPreset?: StrokeWidthPreset;
  kidTemplate?: KidTemplateId;
  controlsLocked?: boolean;
  hasCompletedLauncher?: boolean;
  seedVersion: number;
}

export interface ExportBundle {
  schemaVersion: string;
  exportedAt: string;
  appName: string;
  driftCompatible: boolean;
  learningItems: LearningItem[];
  tracePaths: TracePath[];
}
