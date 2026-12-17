import { AppSettings, LearningItem, TracePath } from '../types/curriculum';

const DB_NAME = 'AlifAbacusOfflineDB';
const DB_VERSION = 1;

export const STORES = {
  LEARNING_ITEMS: 'learning_items',
  TRACE_PATHS: 'trace_paths',
  APP_SETTINGS: 'app_settings',
} as const;

export type StoreName = (typeof STORES)[keyof typeof STORES];

export interface LocalDatabaseAdapter {
  getAll<T>(storeName: StoreName): Promise<T[]>;
  getById<T>(storeName: StoreName, id: string): Promise<T | undefined>;
  put<T extends { id: string }>(storeName: StoreName, value: T): Promise<void>;
  bulkPut<T extends { id: string }>(storeName: StoreName, values: T[]): Promise<void>;
  delete(storeName: StoreName, id: string): Promise<void>;
  clear(storeName: StoreName): Promise<void>;
}

class MemoryFallbackAdapter implements LocalDatabaseAdapter {
  private stores: Record<StoreName, Map<string, unknown>> = {
    [STORES.LEARNING_ITEMS]: new Map(),
    [STORES.TRACE_PATHS]: new Map(),
    [STORES.APP_SETTINGS]: new Map(),
  };

  async getAll<T>(storeName: StoreName): Promise<T[]> {
    return Array.from(this.stores[storeName].values()) as T[];
  }

  async getById<T>(storeName: StoreName, id: string): Promise<T | undefined> {
    return this.stores[storeName].get(id) as T | undefined;
  }

  async put<T extends { id: string }>(storeName: StoreName, value: T): Promise<void> {
    this.stores[storeName].set(value.id, value);
  }

  async bulkPut<T extends { id: string }>(storeName: StoreName, values: T[]): Promise<void> {
    for (const v of values) {
      this.stores[storeName].set(v.id, v);
    }
  }

  async delete(storeName: StoreName, id: string): Promise<void> {
    this.stores[storeName].delete(id);
  }

  async clear(storeName: StoreName): Promise<void> {
    this.stores[storeName].clear();
  }
}

class IndexedDBAdapter implements LocalDatabaseAdapter {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private fallback: MemoryFallbackAdapter | null = null;

  private open(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORES.LEARNING_ITEMS)) {
          const itemStore = db.createObjectStore(STORES.LEARNING_ITEMS, { keyPath: 'id' });
          itemStore.createIndex('language', 'language', { unique: false });
          itemStore.createIndex('moduleType', 'moduleType', { unique: false });
          itemStore.createIndex('sortOrder', 'sortOrder', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.TRACE_PATHS)) {
          const traceStore = db.createObjectStore(STORES.TRACE_PATHS, { keyPath: 'id' });
          traceStore.createIndex('learningItemId', 'learningItemId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.APP_SETTINGS)) {
          db.createObjectStore(STORES.APP_SETTINGS, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
    });
    return this.dbPromise;
  }

  private async withStore<T>(
    storeName: StoreName,
    mode: IDBTransactionMode,
    fn: (store: IDBObjectStore) => Promise<T> | IDBRequest<T>,
    fallbackFn: (mem: MemoryFallbackAdapter) => Promise<T>
  ): Promise<T> {
    if (this.fallback) return fallbackFn(this.fallback);
    try {
      const db = await this.open();
      return await new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const result = fn(store);
        if (result instanceof IDBRequest) {
          result.onsuccess = () => resolve(result.result);
          result.onerror = () => reject(result.error);
        } else {
          result.then(resolve).catch(reject);
        }
      });
    } catch {
      this.fallback = new MemoryFallbackAdapter();
      return fallbackFn(this.fallback);
    }
  }

  async getAll<T>(storeName: StoreName): Promise<T[]> {
    return this.withStore(
      storeName,
      'readonly',
      (store) => store.getAll() as IDBRequest<T[]>,
      (mem) => mem.getAll<T>(storeName)
    );
  }

  async getById<T>(storeName: StoreName, id: string): Promise<T | undefined> {
    return this.withStore(
      storeName,
      'readonly',
      (store) => store.get(id) as IDBRequest<T | undefined>,
      (mem) => mem.getById<T>(storeName, id)
    );
  }

  async put<T extends { id: string }>(storeName: StoreName, value: T): Promise<void> {
    await this.withStore<unknown>(
      storeName,
      'readwrite',
      (store) => store.put(value) as IDBRequest<unknown>,
      (mem) => mem.put(storeName, value)
    );
  }

  async bulkPut<T extends { id: string }>(storeName: StoreName, values: T[]): Promise<void> {
    if (this.fallback) {
      await this.fallback.bulkPut(storeName, values);
      return;
    }
    try {
      const db = await this.open();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        for (const item of values) {
          store.put(item);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      this.fallback = new MemoryFallbackAdapter();
      await this.fallback.bulkPut(storeName, values);
    }
  }

  async delete(storeName: StoreName, id: string): Promise<void> {
    await this.withStore<unknown>(
      storeName,
      'readwrite',
      (store) => store.delete(id) as IDBRequest<unknown>,
      (mem) => mem.delete(storeName, id)
    );
  }

  async clear(storeName: StoreName): Promise<void> {
    await this.withStore<unknown>(
      storeName,
      'readwrite',
      (store) => store.clear() as IDBRequest<unknown>,
      (mem) => mem.clear(storeName)
    );
  }
}

export const localDb: LocalDatabaseAdapter = new IndexedDBAdapter();

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'singleton',
  adminPin: '1234',
  preferredLanguage: 'en',
  soundEnabled: true,
  guideOpacity: 0.28,
  handedness: 'right',
  tracingStage: 'track',
  strokeWidthPreset: 'medium',
  kidTemplate: 'tiles',
  controlsLocked: false,
  hasCompletedLauncher: false,
  seedVersion: 4,
};

export interface DatabaseSnapshot {
  items: LearningItem[];
  traces: TracePath[];
  settings: AppSettings;
}
