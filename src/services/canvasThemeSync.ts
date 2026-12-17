import { ThemeId } from '../types/curriculum';

export interface ThemeOptionMeta {
  id: ThemeId;
  label: string;
  shortLabel: string;
  description: string;
  swatches: {
    paper: string;
    wood: string;
    ink: string;
    accent: string;
  };
}

export const THEME_OPTIONS: ThemeOptionMeta[] = [
  {
    id: 'montessori-wood',
    label: 'Montessori Wood',
    shortLabel: 'Wood',
    description: 'Warm cotton paper, birch trays, and cedar accents.',
    swatches: {
      paper: '#FDF8EE',
      wood: '#EFE9DC',
      ink: '#2B241D',
      accent: '#C86D3B',
    },
  },
  {
    id: 'low-glare-night',
    label: 'Low-Glare Night',
    shortLabel: 'Night',
    description: 'Soft charcoal slate for calm evening practice.',
    swatches: {
      paper: '#1C2128',
      wood: '#282F38',
      ink: '#F0ECE3',
      accent: '#D98A5C',
    },
  },
  {
    id: 'meadow-sky',
    label: 'Meadow Sky',
    shortLabel: 'Meadow',
    description: 'Morning sky-linen sheets with botanical sage trays.',
    swatches: {
      paper: '#F6FBFD',
      wood: '#E2EEF2',
      ink: '#182C35',
      accent: '#2D805B',
    },
  },
  {
    id: 'high-contrast',
    label: 'High Contrast',
    shortLabel: 'Contrast',
    description: 'Crisp white sheets with bold ink for maximum clarity.',
    swatches: {
      paper: '#FFFFFF',
      wood: '#F2F4F7',
      ink: '#000000',
      accent: '#0044CC',
    },
  },
];

export interface CanvasThemePalette {
  canvasPaper: string;
  canvasGrid: string;
  guideStroke: string;
  guideText: string;
  guideTextRgb: string;
  inkActive: string;
  inkCompleted: string;
  traceStart: string;
  traceEnd: string;
  nuqtaAccent: string;
  surfacePaper: string;
  surfaceWood: string;
  borderStrong: string;
  textSecondary: string;
}

export function applyThemeAttribute(themeId: ThemeId): void {
  document.documentElement.dataset.theme = themeId;
}

export function readCanvasThemePalette(target: Element): CanvasThemePalette {
  const styles = getComputedStyle(target);
  const token = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;

  return {
    canvasPaper: token('--canvas-paper', '#FDF8EE'),
    canvasGrid: token('--canvas-grid', 'rgba(138, 109, 76, 0.16)'),
    guideStroke: token('--guide-stroke', '#3F6C99'),
    guideText: token('--guide-text', 'rgba(44, 33, 24, 0.24)'),
    guideTextRgb: token('--guide-text-rgb', '43, 36, 29'),
    inkActive: token('--ink-active', '#1F4E78'),
    inkCompleted: token('--ink-completed', '#2E6F40'),
    traceStart: token('--trace-start', '#C86D3B'),
    traceEnd: token('--trace-end', '#2E6F40'),
    nuqtaAccent: token('--nuqta-accent', '#B83B2A'),
    surfacePaper: token('--surface-paper', '#FBF9F5'),
    surfaceWood: token('--surface-wood', '#EFE9DC'),
    borderStrong: token('--border-strong', '#C9BDAA'),
    textSecondary: token('--text-secondary', '#6E6256'),
  };
}

export function attachCanvasThemeSync(
  canvas: HTMLCanvasElement,
  redraw: (palette: CanvasThemePalette) => void
): () => void {
  const runRedraw = () => redraw(readCanvasThemePalette(canvas));

  runRedraw();

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes' && mutation.attributeName === 'data-theme') {
        runRedraw();
        break;
      }
    }
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  return () => observer.disconnect();
}
