import {
  AppSettings,
  ExportBundle,
  LearningItem,
  TracePath,
} from '../types/curriculum';
import { DEFAULT_SETTINGS, localDb, STORES } from './database';
import {
  SEED_LEARNING_ITEMS,
  SEED_TIME,
  SEED_TRACE_PATHS,
  SEED_VERSION,
} from '../data/seedCurriculum';

export class CurriculumRepository {
  async initialize(): Promise<{
    items: LearningItem[];
    traces: TracePath[];
    settings: AppSettings;
  }> {
    let settings = await localDb.getById<AppSettings>(STORES.APP_SETTINGS, 'singleton');
    let items = await localDb.getAll<LearningItem>(STORES.LEARNING_ITEMS);
    let traces = await localDb.getAll<TracePath>(STORES.TRACE_PATHS);

    if (!settings || items.length === 0) {
      settings = { ...DEFAULT_SETTINGS, seedVersion: SEED_VERSION };
      await localDb.put(STORES.APP_SETTINGS, settings);
      await localDb.bulkPut(STORES.LEARNING_ITEMS, SEED_LEARNING_ITEMS);
      await localDb.bulkPut(STORES.TRACE_PATHS, SEED_TRACE_PATHS);
      items = [...SEED_LEARNING_ITEMS];
      traces = [...SEED_TRACE_PATHS];
    } else if ((settings.seedVersion ?? 1) < SEED_VERSION) {
      // Non-destructive additive migration: insert new seed letters/words/traces
      // and backfill themeCategory, linkedLetter, letterBreakdown & canonical Qaida sortOrder
      // while preserving any custom admin edits or uploaded media.
      const existingItemMap = new Map(items.map((i) => [i.id, i]));
      const existingTraceMap = new Map(traces.map((t) => [t.id, t]));

      const itemsToUpsert: LearningItem[] = [];
      for (const seedItem of SEED_LEARNING_ITEMS) {
        const existing = existingItemMap.get(seedItem.id);
        if (!existing) {
          itemsToUpsert.push(seedItem);
        } else {
          const needsBackfill =
            (seedItem.language === 'ur' && seedItem.moduleType === 'alphabet' && existing.sortOrder !== seedItem.sortOrder) ||
            (seedItem.themeCategory && !existing.themeCategory) ||
            (seedItem.linkedLetter && !existing.linkedLetter) ||
            (seedItem.letterBreakdown && (!existing.letterBreakdown || existing.letterBreakdown.length === 0));

          if (needsBackfill) {
            itemsToUpsert.push({
              ...existing,
              sortOrder:
                seedItem.language === 'ur' && seedItem.moduleType === 'alphabet'
                  ? seedItem.sortOrder
                  : existing.sortOrder,
              themeCategory: existing.themeCategory ?? seedItem.themeCategory,
              linkedLetter: existing.linkedLetter ?? seedItem.linkedLetter,
              letterBreakdown:
                existing.letterBreakdown && existing.letterBreakdown.length > 0
                  ? existing.letterBreakdown
                  : seedItem.letterBreakdown,
            });
          }
        }
      }

      // Upgrade untouched built-in seed traces with denser curvature points & canvasAspect,
      // while leaving any parent-authored custom traces completely intact.
      const tracesToUpsert: TracePath[] = [];
      for (const seedTrace of SEED_TRACE_PATHS) {
        const existing = existingTraceMap.get(seedTrace.id);
        if (!existing || existing.updatedAt === SEED_TIME) {
          tracesToUpsert.push(seedTrace);
        }
      }

      if (itemsToUpsert.length > 0) {
        await localDb.bulkPut(STORES.LEARNING_ITEMS, itemsToUpsert);
      }
      if (tracesToUpsert.length > 0) {
        await localDb.bulkPut(STORES.TRACE_PATHS, tracesToUpsert);
      }

      settings = {
        ...DEFAULT_SETTINGS,
        ...settings,
        handedness: settings.handedness ?? 'right',
        tracingStage: settings.tracingStage ?? 'track',
        strokeWidthPreset: settings.strokeWidthPreset ?? 'medium',
        kidTemplate: settings.kidTemplate ?? 'tiles',
        controlsLocked: settings.controlsLocked ?? false,
        hasCompletedLauncher: settings.hasCompletedLauncher ?? false,
        seedVersion: SEED_VERSION,
      };
      await localDb.put(STORES.APP_SETTINGS, settings);
      items = await localDb.getAll<LearningItem>(STORES.LEARNING_ITEMS);
      traces = await localDb.getAll<TracePath>(STORES.TRACE_PATHS);
    } else if (
      !settings.handedness ||
      !settings.tracingStage ||
      !settings.strokeWidthPreset ||
      !settings.kidTemplate ||
      settings.controlsLocked === undefined ||
      settings.hasCompletedLauncher === undefined
    ) {
      settings = {
        ...settings,
        handedness: settings.handedness ?? 'right',
        tracingStage: settings.tracingStage ?? 'track',
        strokeWidthPreset: settings.strokeWidthPreset ?? 'medium',
        kidTemplate: settings.kidTemplate ?? 'tiles',
        controlsLocked: settings.controlsLocked ?? false,
        hasCompletedLauncher: settings.hasCompletedLauncher ?? false,
      };
      await localDb.put(STORES.APP_SETTINGS, settings);
    }

    return {
      items: this.sortItems(items),
      traces,
      settings,
    };
  }

  private sortItems(items: LearningItem[]): LearningItem[] {
    return [...items].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getAllItems(): Promise<LearningItem[]> {
    const items = await localDb.getAll<LearningItem>(STORES.LEARNING_ITEMS);
    return this.sortItems(items);
  }

  async saveItem(item: LearningItem): Promise<LearningItem[]> {
    const updated: LearningItem = {
      ...item,
      updatedAt: new Date().toISOString(),
    };
    await localDb.put(STORES.LEARNING_ITEMS, updated);
    return this.getAllItems();
  }

  async bulkSaveItems(
    newItems: LearningItem[],
    mode: 'merge' | 'append' = 'merge'
  ): Promise<{ items: LearningItem[]; importedCount: number; updatedCount: number }> {
    const existing = await this.getAllItems();
    const existingIds = new Set(existing.map((i) => i.id));
    const now = new Date().toISOString();

    let updatedCount = 0;
    let importedCount = 0;

    const prepared: LearningItem[] = newItems.map((item, idx) => {
      const alreadyExists = existingIds.has(item.id);
      if (alreadyExists && mode === 'append') {
        importedCount += 1;
        return {
          ...item,
          id: `${item.id}-${Date.now().toString(36)}-${idx + 1}`,
          updatedAt: now,
        };
      }
      if (alreadyExists) {
        updatedCount += 1;
      } else {
        importedCount += 1;
      }
      return {
        ...item,
        updatedAt: now,
      };
    });

    if (prepared.length > 0) {
      await localDb.bulkPut(STORES.LEARNING_ITEMS, prepared);
    }

    return {
      items: await this.getAllItems(),
      importedCount,
      updatedCount,
    };
  }

  async deleteItem(id: string): Promise<{ items: LearningItem[]; traces: TracePath[] }> {
    await localDb.delete(STORES.LEARNING_ITEMS, id);
    const allTraces = await localDb.getAll<TracePath>(STORES.TRACE_PATHS);
    for (const trace of allTraces) {
      if (trace.learningItemId === id) {
        await localDb.delete(STORES.TRACE_PATHS, trace.id);
      }
    }
    return {
      items: await this.getAllItems(),
      traces: await this.getAllTraces(),
    };
  }

  async reorderItems(reorderedSubset: LearningItem[]): Promise<LearningItem[]> {
    const now = new Date().toISOString();
    const updated = reorderedSubset.map((item, idx) => ({
      ...item,
      sortOrder: idx + 1,
      updatedAt: now,
    }));
    await localDb.bulkPut(STORES.LEARNING_ITEMS, updated);
    return this.getAllItems();
  }

  async getAllTraces(): Promise<TracePath[]> {
    return localDb.getAll<TracePath>(STORES.TRACE_PATHS);
  }

  async saveTracePath(trace: TracePath): Promise<TracePath[]> {
    const normalized: TracePath = {
      ...trace,
      strokes: trace.strokes.map((s, idx) => ({ ...s, strokeIndex: idx })),
      updatedAt: new Date().toISOString(),
    };
    await localDb.put(STORES.TRACE_PATHS, normalized);
    return this.getAllTraces();
  }

  async deleteTracePath(id: string): Promise<TracePath[]> {
    await localDb.delete(STORES.TRACE_PATHS, id);
    return this.getAllTraces();
  }

  async saveSettings(settings: AppSettings): Promise<AppSettings> {
    await localDb.put(STORES.APP_SETTINGS, settings);
    return settings;
  }

  async resetToSeedDefaults(): Promise<{
    items: LearningItem[];
    traces: TracePath[];
    settings: AppSettings;
  }> {
    const existingSettings = await localDb.getById<AppSettings>(STORES.APP_SETTINGS, 'singleton');
    await localDb.clear(STORES.LEARNING_ITEMS);
    await localDb.clear(STORES.TRACE_PATHS);
    await localDb.bulkPut(STORES.LEARNING_ITEMS, SEED_LEARNING_ITEMS);
    await localDb.bulkPut(STORES.TRACE_PATHS, SEED_TRACE_PATHS);
    const settings: AppSettings = existingSettings ?? {
      ...DEFAULT_SETTINGS,
      seedVersion: SEED_VERSION,
    };
    await localDb.put(STORES.APP_SETTINGS, settings);
    return {
      items: this.sortItems(SEED_LEARNING_ITEMS),
      traces: [...SEED_TRACE_PATHS],
      settings,
    };
  }

  async exportBundle(): Promise<ExportBundle> {
    const items = await this.getAllItems();
    const traces = await this.getAllTraces();
    return {
      schemaVersion: '1.1.0',
      exportedAt: new Date().toISOString(),
      appName: 'Alif & Abacus',
      driftCompatible: true,
      learningItems: items,
      tracePaths: traces,
    };
  }

  async importBundle(
    bundle: ExportBundle,
    mode: 'replace' | 'merge'
  ): Promise<{ items: LearningItem[]; traces: TracePath[] }> {
    if (
      !bundle ||
      !Array.isArray(bundle.learningItems) ||
      !Array.isArray(bundle.tracePaths)
    ) {
      throw new Error('Invalid JSON bundle: missing learningItems or tracePaths arrays.');
    }

    for (const item of bundle.learningItems) {
      if (!item.id || !item.symbol || !item.language || !item.moduleType) {
        throw new Error(`Invalid learning item encountered (id: ${item?.id ?? 'unknown'}).`);
      }
    }

    for (const trace of bundle.tracePaths) {
      if (!trace.id || !trace.learningItemId || !Array.isArray(trace.strokes)) {
        throw new Error(`Invalid trace path encountered (id: ${trace?.id ?? 'unknown'}).`);
      }
    }

    if (mode === 'replace') {
      await localDb.clear(STORES.LEARNING_ITEMS);
      await localDb.clear(STORES.TRACE_PATHS);
    }

    await localDb.bulkPut(STORES.LEARNING_ITEMS, bundle.learningItems);
    await localDb.bulkPut(STORES.TRACE_PATHS, bundle.tracePaths);

    return {
      items: await this.getAllItems(),
      traces: await this.getAllTraces(),
    };
  }
}

export const curriculumRepository = new CurriculumRepository();
