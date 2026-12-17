import * as XLSX from 'xlsx';
import {
  LanguageCode,
  LearningItem,
  ModuleType,
  WordThemeCategory,
} from '../types/curriculum';
import { VISUAL_KEY_OPTIONS } from '../components/MontessoriIllustration';

export type CurriculumFieldKey =
  | 'id'
  | 'language'
  | 'moduleType'
  | 'symbol'
  | 'secondarySymbol'
  | 'label'
  | 'bilingualGloss'
  | 'transliteration'
  | 'phonicsPrompt'
  | 'themeCategory'
  | 'linkedLetter'
  | 'letterBreakdown'
  | 'numericValue'
  | 'visualKey'
  | 'audioAssetPath'
  | 'accentTone'
  | 'sortOrder'
  | 'isActive'
  | 'unmapped';

export interface SheetColumnDef {
  id: string;
  headerLabel: string;
  fieldKey: CurriculumFieldKey;
  widthPx: number;
}

export interface BatchDraftRow {
  rowId: string;
  cells: Record<string, string>;
}

export interface FieldMeta {
  key: CurriculumFieldKey;
  label: string;
  defaultHeader: string;
  description: string;
  example: string;
  required?: boolean;
  widthPx: number;
  inputType: 'text' | 'select' | 'number' | 'visual';
  options?: string[];
  aliases: string[];
}

export const CURRICULUM_FIELD_META: Record<CurriculumFieldKey, FieldMeta> = {
  language: {
    key: 'language',
    label: 'Language (en / ur)',
    defaultHeader: 'language',
    description: 'en for English (LTR) or ur for Urdu (RTL)',
    example: 'ur',
    required: true,
    widthPx: 112,
    inputType: 'select',
    options: ['en', 'ur'],
    aliases: ['language', 'lang', 'locale', 'script', 'zaban'],
  },
  moduleType: {
    key: 'moduleType',
    label: 'Module Type',
    defaultHeader: 'moduleType',
    description: 'alphabet, word, or counting',
    example: 'word',
    required: true,
    widthPx: 130,
    inputType: 'select',
    options: ['alphabet', 'word', 'counting'],
    aliases: ['moduletype', 'module', 'type', 'categorytype', 'section', 'kind'],
  },
  symbol: {
    key: 'symbol',
    label: 'Symbol / Letter / Word',
    defaultHeader: 'symbol',
    description: 'Primary character, word, or numeral (e.g. A, ب, 5)',
    example: 'ب',
    required: true,
    widthPx: 135,
    inputType: 'text',
    aliases: ['symbol', 'letter', 'character', 'char', 'harf', 'numeral', 'glyph', 'primary'],
  },
  secondarySymbol: {
    key: 'secondarySymbol',
    label: 'Secondary Symbol',
    defaultHeader: 'secondarySymbol',
    description: 'Lowercase letter or Urdu numeral (e.g. a, ۵)',
    example: 'a',
    widthPx: 135,
    inputType: 'text',
    aliases: ['secondarysymbol', 'secondary', 'lowercase', 'urdunumeral', 'altsymbol'],
  },
  label: {
    key: 'label',
    label: 'Label / Word Name',
    defaultHeader: 'label',
    description: 'Display word or title (e.g. Apple, بلی, Five)',
    example: 'بلی',
    required: true,
    widthPx: 165,
    inputType: 'text',
    aliases: ['label', 'word', 'name', 'title', 'urduword', 'englishword', 'item'],
  },
  bilingualGloss: {
    key: 'bilingualGloss',
    label: 'Bilingual Gloss',
    defaultHeader: 'bilingualGloss',
    description: 'Translation in the paired language (e.g. Cat or سیب)',
    example: 'Cat',
    widthPx: 165,
    inputType: 'text',
    aliases: ['bilingualgloss', 'gloss', 'meaning', 'translation', 'englishmeaning', 'urdumeaning', 'pair'],
  },
  transliteration: {
    key: 'transliteration',
    label: 'Transliteration',
    defaultHeader: 'transliteration',
    description: 'Roman Urdu / pronunciation hint (e.g. Bay — Billi)',
    example: 'Bay — Billi',
    widthPx: 175,
    inputType: 'text',
    aliases: ['transliteration', 'roman', 'romanurdu', 'pronunciation', 'reading'],
  },
  phonicsPrompt: {
    key: 'phonicsPrompt',
    label: 'Phonics Audio Prompt',
    defaultHeader: 'phonicsPrompt',
    description: 'Spoken text for offline speech synthesis',
    example: 'ب سے بلی',
    widthPx: 200,
    inputType: 'text',
    aliases: ['phonicsprompt', 'phonics', 'speech', 'tts', 'audioprompt', 'spoken', 'voice'],
  },
  themeCategory: {
    key: 'themeCategory',
    label: 'Word Theme',
    defaultHeader: 'themeCategory',
    description: 'animals, fruits, nature, or home (for Early Words)',
    example: 'animals',
    widthPx: 130,
    inputType: 'select',
    options: ['', 'animals', 'fruits', 'nature', 'home'],
    aliases: ['themecategory', 'theme', 'topic', 'wordtheme', 'group', 'category'],
  },
  linkedLetter: {
    key: 'linkedLetter',
    label: 'Linked Letter',
    defaultHeader: 'linkedLetter',
    description: 'Starting/featured letter for Alphabet → Word linking',
    example: 'ب',
    widthPx: 120,
    inputType: 'text',
    aliases: ['linkedletter', 'startletter', 'initialletter', 'parentletter', 'linked'],
  },
  letterBreakdown: {
    key: 'letterBreakdown',
    label: 'Letter Breakdown',
    defaultHeader: 'letterBreakdown',
    description: 'Comma-separated letters (e.g. ب, ل, ی or C, A, T)',
    example: 'ب, ل, ی',
    widthPx: 165,
    inputType: 'text',
    aliases: ['letterbreakdown', 'breakdown', 'letters', 'spelling', 'parts', 'haroof'],
  },
  numericValue: {
    key: 'numericValue',
    label: 'Numeric Value (1–10)',
    defaultHeader: 'numericValue',
    description: 'Counting target quantity 1–10',
    example: '3',
    widthPx: 130,
    inputType: 'number',
    aliases: ['numericvalue', 'number', 'count', 'quantity', 'value', 'num'],
  },
  visualKey: {
    key: 'visualKey',
    label: 'Illustration Key',
    defaultHeader: 'visualKey',
    description: 'Built-in Montessori illustration key (e.g. apple, cat, star)',
    example: 'cat',
    widthPx: 145,
    inputType: 'visual',
    options: VISUAL_KEY_OPTIONS.map((v) => v.key),
    aliases: ['visualkey', 'visual', 'illustration', 'icon', 'image', 'graphic', 'art'],
  },
  audioAssetPath: {
    key: 'audioAssetPath',
    label: 'Audio Asset Path',
    defaultHeader: 'audioAssetPath',
    description: 'Optional Flutter/Web asset path (e.g. assets/audio/ur_bay.mp3)',
    example: 'assets/audio/ur_bay.mp3',
    widthPx: 195,
    inputType: 'text',
    aliases: ['audioassetpath', 'audiopath', 'audio', 'soundfile', 'sound', 'mp3'],
  },
  accentTone: {
    key: 'accentTone',
    label: 'Accent Tone',
    defaultHeader: 'accentTone',
    description: 'cedar, sage, cobalt, or ochre',
    example: 'cedar',
    widthPx: 118,
    inputType: 'select',
    options: ['cedar', 'sage', 'cobalt', 'ochre'],
    aliases: ['accenttone', 'accent', 'tone', 'color', 'colour'],
  },
  sortOrder: {
    key: 'sortOrder',
    label: 'Sort Order',
    defaultHeader: 'sortOrder',
    description: 'Display sequence integer (auto-assigned if blank)',
    example: '1',
    widthPx: 105,
    inputType: 'number',
    aliases: ['sortorder', 'sort', 'order', 'index', 'position', 'rank'],
  },
  isActive: {
    key: 'isActive',
    label: 'Active (true/false)',
    defaultHeader: 'isActive',
    description: 'true to show in child mode, false to hide',
    example: 'true',
    widthPx: 112,
    inputType: 'select',
    options: ['true', 'false'],
    aliases: ['isactive', 'active', 'enabled', 'visible', 'published', 'status'],
  },
  id: {
    key: 'id',
    label: 'Item ID (Optional)',
    defaultHeader: 'id',
    description: 'Existing ID to update on merge, or leave blank to auto-generate',
    example: 'ur-word-billi',
    widthPx: 155,
    inputType: 'text',
    aliases: ['id', 'itemid', 'key', 'slug', 'recordid'],
  },
  unmapped: {
    key: 'unmapped',
    label: 'Custom / Ignored Column',
    defaultHeader: 'notes',
    description: 'Kept in Excel exports, not written to curriculum database',
    example: '',
    widthPx: 145,
    inputType: 'text',
    aliases: [],
  },
};

export const ALL_FIELD_KEYS: CurriculumFieldKey[] = [
  'language',
  'moduleType',
  'symbol',
  'secondarySymbol',
  'label',
  'bilingualGloss',
  'transliteration',
  'phonicsPrompt',
  'themeCategory',
  'linkedLetter',
  'letterBreakdown',
  'numericValue',
  'visualKey',
  'audioAssetPath',
  'accentTone',
  'sortOrder',
  'isActive',
  'id',
  'unmapped',
];

export type SheetPresetId = 'full' | 'alphabet' | 'word' | 'counting';

export interface SheetPreset {
  id: SheetPresetId;
  label: string;
  description: string;
  defaultModuleType: ModuleType;
  fields: CurriculumFieldKey[];
}

export const SHEET_PRESETS: SheetPreset[] = [
  {
    id: 'full',
    label: 'Full Curriculum',
    description: 'All bilingual fields across letters, words, and counting',
    defaultModuleType: 'alphabet',
    fields: [
      'language',
      'moduleType',
      'symbol',
      'secondarySymbol',
      'label',
      'bilingualGloss',
      'transliteration',
      'phonicsPrompt',
      'themeCategory',
      'linkedLetter',
      'letterBreakdown',
      'numericValue',
      'visualKey',
      'audioAssetPath',
      'accentTone',
      'sortOrder',
      'isActive',
    ],
  },
  {
    id: 'alphabet',
    label: 'Alphabet Sheet',
    description: 'Streamlined columns for English A–Z and Urdu Haroof',
    defaultModuleType: 'alphabet',
    fields: [
      'language',
      'symbol',
      'secondarySymbol',
      'label',
      'bilingualGloss',
      'transliteration',
      'phonicsPrompt',
      'visualKey',
      'accentTone',
      'sortOrder',
    ],
  },
  {
    id: 'word',
    label: 'Early Words Sheet',
    description: 'Themed vocabulary with linked letters and letter breakdowns',
    defaultModuleType: 'word',
    fields: [
      'language',
      'symbol',
      'label',
      'bilingualGloss',
      'transliteration',
      'phonicsPrompt',
      'themeCategory',
      'linkedLetter',
      'letterBreakdown',
      'visualKey',
      'accentTone',
    ],
  },
  {
    id: 'counting',
    label: 'Counting Sheet',
    description: 'Numerals, quantities 1–10, and audio counting prompts',
    defaultModuleType: 'counting',
    fields: [
      'language',
      'symbol',
      'secondarySymbol',
      'label',
      'bilingualGloss',
      'transliteration',
      'numericValue',
      'phonicsPrompt',
      'visualKey',
      'sortOrder',
    ],
  },
];

let uidCounter = 1;
function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`;
}

export function columnIndexToExcelLetter(index: number): string {
  let n = index;
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

export function buildPresetColumns(presetId: SheetPresetId): SheetColumnDef[] {
  const preset = SHEET_PRESETS.find((p) => p.id === presetId) ?? SHEET_PRESETS[0];
  return preset.fields.map((fieldKey, idx) => {
    const meta = CURRICULUM_FIELD_META[fieldKey];
    return {
      id: `col-${fieldKey}-${idx}`,
      headerLabel: meta.defaultHeader,
      fieldKey,
      widthPx: meta.widthPx,
    };
  });
}

export function createCustomColumn(
  headerLabel: string,
  fieldKey: CurriculumFieldKey = 'unmapped'
): SheetColumnDef {
  const meta = CURRICULUM_FIELD_META[fieldKey];
  return {
    id: nextUid('col'),
    headerLabel: headerLabel.trim() || meta.defaultHeader,
    fieldKey,
    widthPx: meta.widthPx,
  };
}

export function createBlankRow(columns: SheetColumnDef[]): BatchDraftRow {
  const cells: Record<string, string> = {};
  for (const col of columns) {
    cells[col.id] = '';
  }
  return { rowId: nextUid('row'), cells };
}

export function createSampleRows(
  columns: SheetColumnDef[],
  presetId: SheetPresetId
): BatchDraftRow[] {
  const sampleRecords: Array<Partial<Record<CurriculumFieldKey, string>>> =
    presetId === 'counting'
      ? [
          {
            language: 'en',
            moduleType: 'counting',
            symbol: '4',
            secondarySymbol: '۴',
            label: 'Four',
            bilingualGloss: 'چار',
            transliteration: 'Four',
            numericValue: '4',
            phonicsPrompt: 'Four wooden stars. One, two, three, four.',
            visualKey: 'star',
            accentTone: 'cobalt',
            sortOrder: '4',
            isActive: 'true',
          },
          {
            language: 'ur',
            moduleType: 'counting',
            symbol: '۴',
            secondarySymbol: '4',
            label: 'چار',
            bilingualGloss: 'Four',
            transliteration: 'Chaar',
            numericValue: '4',
            phonicsPrompt: 'چار۔ ایک، دو، تین، چار۔',
            visualKey: 'apple',
            accentTone: 'cedar',
            sortOrder: '4',
            isActive: 'true',
          },
        ]
      : presetId === 'word'
      ? [
          {
            language: 'en',
            moduleType: 'word',
            symbol: 'Moon',
            label: 'Moon',
            bilingualGloss: 'چاند',
            transliteration: 'Moon',
            phonicsPrompt: 'Moon. M, O, O, N. Moon.',
            themeCategory: 'nature',
            linkedLetter: 'M',
            letterBreakdown: 'M, O, O, N',
            visualKey: 'moon',
            accentTone: 'cobalt',
            isActive: 'true',
          },
          {
            language: 'ur',
            moduleType: 'word',
            symbol: 'چاند',
            label: 'چاند',
            bilingualGloss: 'Moon',
            transliteration: 'Chaand',
            phonicsPrompt: 'چاند۔ چ، ا، ن، د۔ چاند۔',
            themeCategory: 'nature',
            linkedLetter: 'چ',
            letterBreakdown: 'چ, ا, ن, د',
            visualKey: 'moon',
            accentTone: 'sage',
            isActive: 'true',
          },
          {
            language: 'ur',
            moduleType: 'word',
            symbol: 'آم',
            label: 'آم',
            bilingualGloss: 'Mango',
            transliteration: 'Aam',
            phonicsPrompt: 'آم۔ آ، م۔ آم۔',
            themeCategory: 'fruits',
            linkedLetter: 'آ',
            letterBreakdown: 'آ, م',
            visualKey: 'mango',
            accentTone: 'ochre',
            isActive: 'true',
          },
        ]
      : [
          {
            language: 'en',
            moduleType: 'alphabet',
            symbol: 'K',
            secondarySymbol: 'k',
            label: 'Kite',
            bilingualGloss: 'پتنگ',
            transliteration: 'K — Kite',
            phonicsPrompt: 'K is for Kite.',
            visualKey: 'kite',
            accentTone: 'cobalt',
            sortOrder: '11',
            isActive: 'true',
          },
          {
            language: 'ur',
            moduleType: 'alphabet',
            symbol: 'ت',
            secondarySymbol: 'ت',
            label: 'تتلی',
            bilingualGloss: 'Butterfly',
            transliteration: 'Tay — Titli',
            phonicsPrompt: 'ت سے تتلی',
            visualKey: 'butterfly',
            accentTone: 'cedar',
            sortOrder: '4',
            isActive: 'true',
          },
          {
            language: 'ur',
            moduleType: 'word',
            symbol: 'پھول',
            label: 'پھول',
            bilingualGloss: 'Flower',
            transliteration: 'Phool',
            phonicsPrompt: 'پھول۔ پ، ہ، و، ل۔ پھول۔',
            themeCategory: 'nature',
            linkedLetter: 'پ',
            letterBreakdown: 'پ, ہ, و, ل',
            visualKey: 'flower',
            accentTone: 'sage',
            sortOrder: '20',
            isActive: 'true',
          },
        ];

  return sampleRecords.map((rec) => {
    const cells: Record<string, string> = {};
    for (const col of columns) {
      cells[col.id] = col.fieldKey === 'unmapped' ? '' : rec[col.fieldKey] ?? '';
    }
    return { rowId: nextUid('row'), cells };
  });
}

export function learningItemsToRows(
  items: LearningItem[],
  columns: SheetColumnDef[]
): BatchDraftRow[] {
  return items.map((item) => {
    const cells: Record<string, string> = {};
    for (const col of columns) {
      switch (col.fieldKey) {
        case 'id':
          cells[col.id] = item.id;
          break;
        case 'language':
          cells[col.id] = item.language;
          break;
        case 'moduleType':
          cells[col.id] = item.moduleType;
          break;
        case 'symbol':
          cells[col.id] = item.symbol;
          break;
        case 'secondarySymbol':
          cells[col.id] = item.secondarySymbol ?? '';
          break;
        case 'label':
          cells[col.id] = item.label;
          break;
        case 'bilingualGloss':
          cells[col.id] = item.bilingualGloss ?? '';
          break;
        case 'transliteration':
          cells[col.id] = item.transliteration ?? '';
          break;
        case 'phonicsPrompt':
          cells[col.id] = item.phonicsPrompt;
          break;
        case 'themeCategory':
          cells[col.id] = item.themeCategory ?? '';
          break;
        case 'linkedLetter':
          cells[col.id] = item.linkedLetter ?? '';
          break;
        case 'letterBreakdown':
          cells[col.id] = item.letterBreakdown?.join(', ') ?? '';
          break;
        case 'numericValue':
          cells[col.id] = item.numericValue !== undefined ? String(item.numericValue) : '';
          break;
        case 'visualKey':
          cells[col.id] = item.visualKey;
          break;
        case 'audioAssetPath':
          cells[col.id] = item.audioAssetPath ?? '';
          break;
        case 'accentTone':
          cells[col.id] = item.accentTone ?? 'cedar';
          break;
        case 'sortOrder':
          cells[col.id] = String(item.sortOrder);
          break;
        case 'isActive':
          cells[col.id] = item.isActive ? 'true' : 'false';
          break;
        default:
          cells[col.id] = '';
      }
    }
    return { rowId: nextUid('row'), cells };
  });
}

export function inferFieldKeyFromHeader(rawHeader: string): CurriculumFieldKey {
  const normalized = rawHeader
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  if (!normalized) return 'unmapped';

  for (const key of ALL_FIELD_KEYS) {
    if (key === 'unmapped') continue;
    const meta = CURRICULUM_FIELD_META[key];
    if (key.toLowerCase() === normalized || meta.aliases.includes(normalized)) {
      return key;
    }
  }
  return 'unmapped';
}

export function looksLikeHeaderRow(cells: string[]): boolean {
  const nonEmpty = cells.map((c) => c.trim()).filter(Boolean);
  if (nonEmpty.length < 2) return false;
  let matched = 0;
  for (const cell of nonEmpty) {
    if (inferFieldKeyFromHeader(cell) !== 'unmapped') {
      matched += 1;
    }
  }
  return matched >= 2 && matched / nonEmpty.length >= 0.5;
}

export interface RowValidationResult {
  rowId: string;
  status: 'blank' | 'valid' | 'invalid';
  errors: Record<string, string>; // columnId -> message
  generalErrors: string[];
  resolvedLanguage: LanguageCode;
  normalizedItem?: LearningItem;
}

export interface BatchDefaults {
  defaultLanguage: LanguageCode;
  defaultModuleType: ModuleType;
}

const VALID_THEMES: ReadonlySet<string> = new Set(['animals', 'fruits', 'nature', 'home']);
const VALID_TONES: ReadonlySet<string> = new Set(['cedar', 'sage', 'cobalt', 'ochre']);
const VALID_VISUALS: ReadonlySet<string> = new Set(VISUAL_KEY_OPTIONS.map((v) => v.key));

function normalizeLanguage(raw: string): LanguageCode | null {
  const v = raw.trim().toLowerCase();
  if (v === 'en' || v === 'eng' || v === 'english') return 'en';
  if (v === 'ur' || v === 'urd' || v === 'urdu' || v === 'اردو') return 'ur';
  return null;
}

function normalizeModuleType(raw: string): ModuleType | null {
  const v = raw.trim().toLowerCase();
  if (v === 'alphabet' || v === 'letter' || v === 'letters' || v === 'abc' || v === 'harf') {
    return 'alphabet';
  }
  if (v === 'word' || v === 'words' || v === 'vocab' || v === 'vocabulary') {
    return 'word';
  }
  if (v === 'counting' || v === 'count' || v === 'number' || v === 'numbers' || v === 'math') {
    return 'counting';
  }
  return null;
}

function normalizeBoolean(raw: string): boolean | null {
  const v = raw.trim().toLowerCase();
  if (!v) return true;
  if (v === 'true' || v === 'yes' || v === '1' || v === 'y' || v === 'active') return true;
  if (v === 'false' || v === 'no' || v === '0' || v === 'n' || v === 'inactive') return false;
  return null;
}

export function validateBatchRows(
  rows: BatchDraftRow[],
  columns: SheetColumnDef[],
  existingItems: LearningItem[],
  defaults: BatchDefaults
): RowValidationResult[] {
  const colByField = new Map<CurriculumFieldKey, SheetColumnDef>();
  for (const col of columns) {
    if (col.fieldKey !== 'unmapped' && !colByField.has(col.fieldKey)) {
      colByField.set(col.fieldKey, col);
    }
  }

  const existingById = new Map(existingItems.map((i) => [i.id, i]));
  const maxSortByGroup = new Map<string, number>();
  for (const item of existingItems) {
    const gk = `${item.language}:${item.moduleType}`;
    maxSortByGroup.set(gk, Math.max(maxSortByGroup.get(gk) ?? 0, item.sortOrder));
  }

  const now = new Date().toISOString();
  const batchStamp = Date.now().toString(36);

  return rows.map((row, rowIndex) => {
    const hasAnyContent = columns.some((c) => (row.cells[c.id] ?? '').trim().length > 0);
    if (!hasAnyContent) {
      return {
        rowId: row.rowId,
        status: 'blank',
        errors: {},
        generalErrors: [],
        resolvedLanguage: defaults.defaultLanguage,
      };
    }

    const errors: Record<string, string> = {};
    const generalErrors: string[] = [];

    const readField = (key: CurriculumFieldKey): { col?: SheetColumnDef; value: string } => {
      const col = colByField.get(key);
      return { col, value: col ? (row.cells[col.id] ?? '').trim() : '' };
    };

    // Language
    const langField = readField('language');
    let language: LanguageCode = defaults.defaultLanguage;
    if (langField.col && langField.value) {
      const parsed = normalizeLanguage(langField.value);
      if (!parsed) {
        errors[langField.col.id] = 'Use "en" (English) or "ur" (Urdu).';
      } else {
        language = parsed;
      }
    }

    // Module type
    const modField = readField('moduleType');
    let moduleType: ModuleType = defaults.defaultModuleType;
    if (modField.col && modField.value) {
      const parsed = normalizeModuleType(modField.value);
      if (!parsed) {
        errors[modField.col.id] = 'Use "alphabet", "word", or "counting".';
      } else {
        moduleType = parsed;
      }
    }

    // Symbol (required)
    const symbolField = readField('symbol');
    const symbol = symbolField.value;
    if (!symbolField.col) {
      generalErrors.push('Map a column to "symbol" to import rows.');
    } else if (!symbol) {
      errors[symbolField.col.id] = 'Symbol / character is required.';
    }

    // Label (required)
    const labelField = readField('label');
    const label = labelField.value;
    if (!labelField.col) {
      generalErrors.push('Map a column to "label" to import rows.');
    } else if (!label) {
      errors[labelField.col.id] = 'Label / display word is required.';
    }

    // Theme category
    const themeField = readField('themeCategory');
    let themeCategory: WordThemeCategory | undefined;
    if (themeField.col && themeField.value) {
      const t = themeField.value.toLowerCase();
      if (!VALID_THEMES.has(t)) {
        errors[themeField.col.id] = 'Use animals, fruits, nature, or home.';
      } else {
        themeCategory = t as WordThemeCategory;
      }
    }

    // Accent tone
    const toneField = readField('accentTone');
    let accentTone: 'cedar' | 'sage' | 'cobalt' | 'ochre' = 'cedar';
    if (toneField.col && toneField.value) {
      const tone = toneField.value.toLowerCase();
      if (!VALID_TONES.has(tone)) {
        errors[toneField.col.id] = 'Use cedar, sage, cobalt, or ochre.';
      } else {
        accentTone = tone as 'cedar' | 'sage' | 'cobalt' | 'ochre';
      }
    }

    // Numeric value
    const numField = readField('numericValue');
    let numericValue: number | undefined;
    if (numField.value) {
      const parsedNum = Number(numField.value);
      if (!Number.isInteger(parsedNum) || parsedNum < 1 || parsedNum > 20) {
        if (numField.col) {
          errors[numField.col.id] = 'Enter a whole number between 1 and 20.';
        }
      } else {
        numericValue = parsedNum;
      }
    } else if (moduleType === 'counting') {
      const inferredFromSymbol = Number(symbol);
      if (Number.isInteger(inferredFromSymbol) && inferredFromSymbol >= 1 && inferredFromSymbol <= 20) {
        numericValue = inferredFromSymbol;
      } else if (numField.col) {
        errors[numField.col.id] = 'Counting items need a numericValue (1–10).';
      } else {
        numericValue = 1;
      }
    }

    // Sort order
    const sortField = readField('sortOrder');
    const groupKey = `${language}:${moduleType}`;
    let sortOrder: number;
    if (sortField.value) {
      const parsedSort = Number(sortField.value);
      if (!Number.isFinite(parsedSort) || parsedSort < 0) {
        if (sortField.col) {
          errors[sortField.col.id] = 'Sort order must be a positive number.';
        }
        sortOrder = (maxSortByGroup.get(groupKey) ?? 0) + 1;
      } else {
        sortOrder = Math.round(parsedSort);
      }
    } else {
      const nextSort = (maxSortByGroup.get(groupKey) ?? 0) + 1;
      maxSortByGroup.set(groupKey, nextSort);
      sortOrder = nextSort;
    }

    // Active flag
    const activeField = readField('isActive');
    let isActive = true;
    if (activeField.col && activeField.value) {
      const parsedBool = normalizeBoolean(activeField.value);
      if (parsedBool === null) {
        errors[activeField.col.id] = 'Use true or false.';
      } else {
        isActive = parsedBool;
      }
    }

    // Visual key
    const visualField = readField('visualKey');
    let visualKey = 'star';
    if (visualField.value) {
      const vk = visualField.value.toLowerCase();
      if (!VALID_VISUALS.has(vk)) {
        if (visualField.col) {
          errors[visualField.col.id] = `Unknown visual "${visualField.value}". Pick a valid illustration key.`;
        }
      } else {
        visualKey = vk;
      }
    }

    const hasErrors = Object.keys(errors).length > 0 || generalErrors.length > 0;
    if (hasErrors) {
      return {
        rowId: row.rowId,
        status: 'invalid',
        errors,
        generalErrors,
        resolvedLanguage: language,
      };
    }

    const idField = readField('id');
    const resolvedId =
      idField.value || `${language}-${moduleType}-batch-${batchStamp}-${rowIndex + 1}`;
    const existing = existingById.get(resolvedId);

    const secondarySymbol = readField('secondarySymbol').value || existing?.secondarySymbol || undefined;
    const bilingualGloss = readField('bilingualGloss').value || existing?.bilingualGloss || undefined;
    const transliteration = readField('transliteration').value || existing?.transliteration || undefined;
    const phonicsRaw = readField('phonicsPrompt').value;
    const phonicsPrompt =
      phonicsRaw ||
      existing?.phonicsPrompt ||
      (language === 'ur' ? `${symbol}، ${label}` : `${symbol} — ${label}`);

    const linkedLetter = readField('linkedLetter').value || existing?.linkedLetter || undefined;
    const breakdownRaw = readField('letterBreakdown').value;
    const letterBreakdown = breakdownRaw
      ? breakdownRaw
          .split(/[,،|/]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : existing?.letterBreakdown;

    const audioAssetPath = readField('audioAssetPath').value || existing?.audioAssetPath || undefined;

    const normalizedItem: LearningItem = {
      id: resolvedId,
      language,
      moduleType,
      symbol,
      secondarySymbol,
      label,
      bilingualGloss,
      transliteration,
      phonicsPrompt,
      themeCategory: themeCategory ?? existing?.themeCategory,
      linkedLetter,
      letterBreakdown,
      numericValue,
      visualKey,
      customImageDataUrl: existing?.customImageDataUrl,
      audioAssetPath,
      customAudioDataUrl: existing?.customAudioDataUrl,
      fontFamilyOverride:
        language === 'ur'
          ? existing?.fontFamilyOverride ?? "'Jameel Noori Nastaliq', 'Noto Nastaliq Urdu', serif"
          : existing?.fontFamilyOverride,
      accentTone,
      sortOrder,
      isActive,
      updatedAt: now,
    };

    return {
      rowId: row.rowId,
      status: 'valid',
      errors: {},
      generalErrors: [],
      resolvedLanguage: language,
      normalizedItem,
    };
  });
}

function getNonEmptyExportRows(
  columns: SheetColumnDef[],
  rows: BatchDraftRow[]
): string[][] {
  return rows
    .filter((r) => columns.some((c) => (r.cells[c.id] ?? '').trim().length > 0))
    .map((r) => columns.map((c) => r.cells[c.id] ?? ''));
}

export function exportSheetToXlsx(
  columns: SheetColumnDef[],
  rows: BatchDraftRow[],
  filename = 'alif-abacus-batch-template.xlsx',
  presetId: SheetPresetId = 'full',
  includeSampleWhenEmpty = true
): void {
  const headerRow = columns.map((c) => c.headerLabel);
  let dataRows = getNonEmptyExportRows(columns, rows);

  if (dataRows.length === 0 && includeSampleWhenEmpty) {
    const samples = createSampleRows(columns, presetId);
    dataRows = samples.map((r) => columns.map((c) => r.cells[c.id] ?? ''));
  }

  const aoa: string[][] = [headerRow, ...dataRows];
  const worksheet = XLSX.utils.aoa_to_sheet(aoa);
  worksheet['!cols'] = columns.map((c) => ({
    wch: Math.max(14, Math.round(c.widthPx / 7.5)),
  }));

  const guideAoa: string[][] = [
    ['Header Name', 'Mapped Field', 'Required', 'Allowed Values / Notes', 'Example'],
    ...columns.map((c) => {
      const meta = CURRICULUM_FIELD_META[c.fieldKey];
      return [
        c.headerLabel,
        c.fieldKey,
        meta.required ? 'Yes' : 'Optional',
        meta.description,
        meta.example,
      ];
    }),
    [],
    ['Available Illustration Keys (visualKey):'],
    [VISUAL_KEY_OPTIONS.map((v) => v.key).join(', ')],
  ];
  const guideSheet = XLSX.utils.aoa_to_sheet(guideAoa);
  guideSheet['!cols'] = [
    { wch: 22 },
    { wch: 18 },
    { wch: 10 },
    { wch: 46 },
    { wch: 20 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Curriculum Data');
  XLSX.utils.book_append_sheet(workbook, guideSheet, 'Field Guide');
  XLSX.writeFile(workbook, filename);
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportSheetToCsv(
  columns: SheetColumnDef[],
  rows: BatchDraftRow[],
  filename = 'alif-abacus-batch-template.csv',
  presetId: SheetPresetId = 'full',
  includeSampleWhenEmpty = true
): void {
  const headerRow = columns.map((c) => c.headerLabel);
  let dataRows = getNonEmptyExportRows(columns, rows);
  if (dataRows.length === 0 && includeSampleWhenEmpty) {
    const samples = createSampleRows(columns, presetId);
    dataRows = samples.map((r) => columns.map((c) => r.cells[c.id] ?? ''));
  }

  const lines = [headerRow, ...dataRows].map((line) =>
    line.map(escapeCsvCell).join(',')
  );
  // Prefix UTF-8 BOM so Microsoft Excel preserves Urdu Nastaliq script cleanly
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function parseSpreadsheetFile(file: File): Promise<{
  columns: SheetColumnDef[];
  rows: BatchDraftRow[];
  sheetName: string;
}> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded workbook has no readable worksheets.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  if (rawMatrix.length === 0) {
    throw new Error('The uploaded sheet is empty.');
  }

  const headerCells = (rawMatrix[0] ?? []).map((cell, idx) => {
    const text = String(cell ?? '').trim();
    return text || `Column ${columnIndexToExcelLetter(idx)}`;
  });

  const usedFields = new Set<CurriculumFieldKey>();
  const columns: SheetColumnDef[] = headerCells.map((headerLabel) => {
    let fieldKey = inferFieldKeyFromHeader(headerLabel);
    if (fieldKey !== 'unmapped' && usedFields.has(fieldKey)) {
      fieldKey = 'unmapped';
    }
    if (fieldKey !== 'unmapped') {
      usedFields.add(fieldKey);
    }
    return createCustomColumn(headerLabel, fieldKey);
  });

  const dataRows: BatchDraftRow[] = rawMatrix.slice(1).map((rawRow) => {
    const cells: Record<string, string> = {};
    columns.forEach((col, colIdx) => {
      cells[col.id] = String(rawRow[colIdx] ?? '').trim();
    });
    return { rowId: nextUid('row'), cells };
  });

  if (dataRows.length === 0) {
    dataRows.push(createBlankRow(columns), createBlankRow(columns), createBlankRow(columns));
  }

  return {
    columns,
    rows: dataRows,
    sheetName: firstSheetName,
  };
}

export function parseClipboardMatrix(rawText: string): string[][] {
  const cleaned = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = cleaned.split('\n');
  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  if (lines.length === 0) return [];

  const hasTabs = lines.some((l) => l.includes('\t'));
  if (hasTabs) {
    return lines.map((line) => line.split('\t').map((cell) => cell.trim()));
  }

  // Fallback CSV split respecting quoted fields
  return lines.map((line) => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  });
}

export interface SavedHeaderTemplate {
  id: string;
  name: string;
  defaultLanguage: LanguageCode;
  defaultModuleType: ModuleType;
  columns: SheetColumnDef[];
  updatedAt: string;
}

const SAVED_TEMPLATES_KEY = 'alif_abacus_excel_header_templates_v1';

export function loadSavedHeaderTemplates(): SavedHeaderTemplate[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_TEMPLATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedHeaderTemplate =>
        Boolean(
          item &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            Array.isArray(item.columns) &&
            item.columns.length > 0
        )
    );
  } catch {
    return [];
  }
}

export function saveHeaderTemplate(
  name: string,
  columns: SheetColumnDef[],
  defaults: BatchDefaults
): SavedHeaderTemplate[] {
  const existing = loadSavedHeaderTemplates();
  const trimmed = name.trim() || `Custom Headers (${columns.length} cols)`;
  const match = existing.find((t) => t.name.toLowerCase() === trimmed.toLowerCase());
  const nextEntry: SavedHeaderTemplate = {
    id: match?.id ?? nextUid('tpl'),
    name: trimmed,
    defaultLanguage: defaults.defaultLanguage,
    defaultModuleType: defaults.defaultModuleType,
    columns: columns.map((c) => ({ ...c })),
    updatedAt: new Date().toISOString(),
  };

  const nextList = match
    ? existing.map((t) => (t.id === match.id ? nextEntry : t))
    : [nextEntry, ...existing];

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVED_TEMPLATES_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }
  return nextList;
}

export function deleteHeaderTemplate(templateId: string): SavedHeaderTemplate[] {
  const nextList = loadSavedHeaderTemplates().filter((t) => t.id !== templateId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVED_TEMPLATES_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }
  return nextList;
}

export function formatHeadersForClipboard(columns: SheetColumnDef[]): string {
  return columns.map((c) => c.headerLabel.trim() || c.fieldKey).join('\t');
}
