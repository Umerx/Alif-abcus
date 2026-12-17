import Dexie, { type Table } from 'dexie';
import { ThemeId } from '../types/curriculum';

export interface ThemePreferenceRecord {
  id: string; // 'global'
  themeId: ThemeId;
  updatedAt: number;
}

const VALID_THEMES: ReadonlySet<string> = new Set([
  'montessori-wood',
  'low-glare-night',
  'meadow-sky',
  'high-contrast',
]);

export class AlifAbacusThemeDb extends Dexie {
  settings!: Table<ThemePreferenceRecord, string>;

  constructor() {
    super('alif_abacus_db');
    this.version(1).stores({
      settings: 'id, updatedAt',
    });
  }
}

export const themeDb = new AlifAbacusThemeDb();

export async function loadThemePreference(): Promise<ThemeId> {
  try {
    const row = await themeDb.settings.get('global');
    if (row && VALID_THEMES.has(row.themeId)) {
      return row.themeId;
    }
  } catch {
    // Fallback cleanly if IndexedDB is unavailable in restricted contexts
  }
  return 'montessori-wood';
}

export async function saveThemePreference(themeId: ThemeId): Promise<void> {
  try {
    await themeDb.settings.put({
      id: 'global',
      themeId,
      updatedAt: Date.now(),
    });
  } catch {
    // Ignore storage write errors gracefully
  }
}
