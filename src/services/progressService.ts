import { useSyncExternalStore } from 'react';
import type { BadgeRecord, SpaceModuleId } from '../types/space';

export interface UnlockBadgeInput {
  id: string;
  project: SpaceModuleId;
  zh: string;
  pinyin: string;
  en: string;
  color: string;
}

export interface ExplorerProgressState {
  badges: Record<string, BadgeRecord>;
  totalEnglishReads: number;
  completedQuizzes: Record<string, boolean>;
}

type Listener = () => void;

const STORAGE_KEY = 'space-explorer-progress-v1';
const LOCK_STORE = 'progress-writes';

const createEmptyState = (): ExplorerProgressState => ({
  badges: {},
  totalEnglishReads: 0,
  completedQuizzes: {},
});

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidBadgeRecord(value: unknown): value is BadgeRecord {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    (item.project === 'solar' || item.project === 'galaxy' || item.project === 'rocket') &&
    typeof item.zh === 'string' &&
    typeof item.pinyin === 'string' &&
    typeof item.en === 'string' &&
    typeof item.color === 'string' &&
    typeof item.learnedEnCount === 'number' &&
    Number.isFinite(item.learnedEnCount) &&
    typeof item.unlockedAt === 'number' &&
    Number.isFinite(item.unlockedAt)
  );
}

function parseState(raw: string | null): ExplorerProgressState {
  try {
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return createEmptyState();

    const badges: Record<string, BadgeRecord> = {};
    if (parsed.badges && typeof parsed.badges === 'object') {
      for (const [key, val] of Object.entries(parsed.badges as Record<string, unknown>)) {
        if (isValidBadgeRecord(val)) {
          badges[key] = val;
        }
      }
    }

    const completedQuizzes: Record<string, boolean> = {};
    if (parsed.completedQuizzes && typeof parsed.completedQuizzes === 'object') {
      for (const [key, val] of Object.entries(parsed.completedQuizzes as Record<string, unknown>)) {
        if (val === true) {
          completedQuizzes[key] = true;
        }
      }
    }

    const totalEnglishReads =
      typeof parsed.totalEnglishReads === 'number' &&
      Number.isFinite(parsed.totalEnglishReads) &&
      parsed.totalEnglishReads >= 0
        ? Math.floor(parsed.totalEnglishReads)
        : 0;

    return {
      badges,
      totalEnglishReads,
      completedQuizzes,
    };
  } catch {
    return createEmptyState();
  }
}

function readSnapshot(storage: Storage | null): string | null | undefined {
  try {
    return storage?.getItem(STORAGE_KEY);
  } catch {
    return undefined;
  }
}

let persistedSnapshot = readSnapshot(getStorage());
let state = parseState(persistedSnapshot ?? null);
const listeners = new Set<Listener>();
let lockDatabase: Promise<IDBDatabase> | undefined;

function publishState(nextState: ExplorerProgressState): void {
  if (nextState === state) return;
  state = nextState;
  for (const listener of listeners) {
    listener();
  }
}

function readLatestState(storage: Storage | null): ExplorerProgressState {
  const snapshot = readSnapshot(storage);
  if (snapshot === undefined || snapshot === persistedSnapshot) return state;
  persistedSnapshot = snapshot;
  return parseState(snapshot);
}

function withIndexedDbLock(commit: () => void): Promise<void> {
  lockDatabase ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(`${STORAGE_KEY}-lock`);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(LOCK_STORE);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => {
        database.close();
        lockDatabase = undefined;
      };
      resolve(database);
    };
  });

  return lockDatabase.then((database) => new Promise<void>((resolve, reject) => {
    // 无 Web Locks 时，用互斥的 IndexedDB 写事务串行更新原有 localStorage 存档。
    const transaction = database.transaction(LOCK_STORE, 'readwrite');
    transaction.onabort = () => reject(transaction.error);
    transaction.objectStore(LOCK_STORE).get(STORAGE_KEY).onsuccess = () => {
      try {
        commit();
        resolve();
      } catch (error) {
        reject(error);
      }
    };
  }));
}

function updateProgress(update: (current: ExplorerProgressState) => ExplorerProgressState): void {
  let started = false;
  const commit = (): void => {
    started = true;
    const storage = getStorage();
    const latest = readLatestState(storage);
    const next = update(latest);
    if (storage && next !== latest) {
      try {
        const snapshot = JSON.stringify(next);
        storage.setItem(STORAGE_KEY, snapshot);
        persistedSnapshot = snapshot;
      } catch {
        // 存储不可写时，当前标签页仍可继续记录进度。
      }
    }
    publishState(next);
  };

  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  if (!locks && typeof indexedDB === 'undefined') {
    commit();
    return;
  }

  // 同源标签页共用一把锁，串行读取、更新并写入存档。
  const write = locks ? locks.request(STORAGE_KEY, commit) : withIndexedDbLock(commit);
  void write.catch((error: unknown) => {
    if (started) throw error;
    commit();
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    const storage = getStorage();
    if (event.storageArea === storage && (event.key === STORAGE_KEY || event.key === null)) {
      publishState(readLatestState(storage));
    }
  });
}

export const progressService = {
  getState(): ExplorerProgressState {
    return state;
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  unlockBadge(input: UnlockBadgeInput): void {
    updateProgress((current) => {
      const existing = current.badges[input.id];
      if (
        existing &&
        existing.project === input.project &&
        existing.zh === input.zh &&
        existing.pinyin === input.pinyin &&
        existing.en === input.en &&
        existing.color === input.color
      ) {
        return current;
      }

      const record: BadgeRecord = existing
        ? { ...existing, ...input }
        : { ...input, learnedEnCount: 0, unlockedAt: Date.now() };

      return {
        ...current,
        badges: {
          ...current.badges,
          [input.id]: record,
        },
      };
    });
  },

  recordEnglishRead(target: string | UnlockBadgeInput): void {
    const id = typeof target === 'string' ? target : target.id;
    updateProgress((current) => {
      const existing = current.badges[id];
      let badges = current.badges;
      if (existing) {
        badges = {
          ...badges,
          [id]: { ...existing, learnedEnCount: existing.learnedEnCount + 1 },
        };
      } else if (typeof target !== 'string') {
        badges = {
          ...badges,
          [id]: { ...target, learnedEnCount: 1, unlockedAt: Date.now() },
        };
      }

      return {
        ...current,
        badges,
        totalEnglishReads: current.totalEnglishReads + 1,
      };
    });
  },

  markQuizCompleted(quizId: string): void {
    if (!quizId) return;
    updateProgress((current) => {
      if (current.completedQuizzes[quizId]) return current;
      return {
        ...current,
        completedQuizzes: {
          ...current.completedQuizzes,
          [quizId]: true,
        },
      };
    });
  },

  resetProgress(): void {
    updateProgress(createEmptyState);
  },
};

export function useExplorerProgress(): ExplorerProgressState {
  return useSyncExternalStore(
    progressService.subscribe,
    progressService.getState,
    progressService.getState,
  );
}
