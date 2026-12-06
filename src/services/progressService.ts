import { useSyncExternalStore } from 'react';
import type { BadgeRecord } from '../types/space';

export interface UnlockBadgeInput {
  id: string;
  project: 'solar' | 'galaxy';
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
    (item.project === 'solar' || item.project === 'galaxy') &&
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

function loadState(): ExplorerProgressState {
  const storage = getStorage();
  if (!storage) return createEmptyState();

  try {
    const raw = storage.getItem(STORAGE_KEY);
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

function persistState(nextState: ExplorerProgressState): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // 隐私模式或存储配额不足时静默降级
  }
}

let state: ExplorerProgressState = loadState();
const listeners = new Set<Listener>();

function commitState(nextState: ExplorerProgressState): void {
  state = nextState;
  persistState(state);
  for (const listener of listeners) {
    listener();
  }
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
    const existing = state.badges[input.id];
    if (
      existing &&
      existing.project === input.project &&
      existing.zh === input.zh &&
      existing.pinyin === input.pinyin &&
      existing.en === input.en &&
      existing.color === input.color
    ) {
      return;
    }

    const record: BadgeRecord = existing
      ? {
          ...existing,
          project: input.project,
          zh: input.zh,
          pinyin: input.pinyin,
          en: input.en,
          color: input.color,
        }
      : {
          id: input.id,
          project: input.project,
          zh: input.zh,
          pinyin: input.pinyin,
          en: input.en,
          color: input.color,
          learnedEnCount: 0,
          unlockedAt: Date.now(),
        };

    commitState({
      ...state,
      badges: {
        ...state.badges,
        [input.id]: record,
      },
    });
  },

  recordEnglishRead(target: string | UnlockBadgeInput): void {
    const id = typeof target === 'string' ? target : target.id;
    const existing = state.badges[id];

    let nextBadges = state.badges;
    if (existing) {
      nextBadges = {
        ...state.badges,
        [id]: {
          ...existing,
          learnedEnCount: existing.learnedEnCount + 1,
        },
      };
    } else if (typeof target !== 'string') {
      nextBadges = {
        ...state.badges,
        [id]: {
          id: target.id,
          project: target.project,
          zh: target.zh,
          pinyin: target.pinyin,
          en: target.en,
          color: target.color,
          learnedEnCount: 1,
          unlockedAt: Date.now(),
        },
      };
    }

    commitState({
      ...state,
      badges: nextBadges,
      totalEnglishReads: state.totalEnglishReads + 1,
    });
  },

  markQuizCompleted(quizId: string): void {
    if (!quizId || state.completedQuizzes[quizId]) return;
    commitState({
      ...state,
      completedQuizzes: {
        ...state.completedQuizzes,
        [quizId]: true,
      },
    });
  },

  resetProgress(): void {
    commitState(createEmptyState());
  },
};

export function useExplorerProgress(): ExplorerProgressState {
  return useSyncExternalStore(
    progressService.subscribe,
    progressService.getState,
    progressService.getState,
  );
}
