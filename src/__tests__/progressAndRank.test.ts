import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildRankPraiseSpeech,
  getAstronautRank,
} from '../utils/astronautRank';
import type { UnlockBadgeInput } from '../services/progressService';

const STORAGE_KEY = 'space-explorer-progress-v1';
const FORBIDDEN_DASH_PATTERN = /—| - /;

function createMemoryStorage(initialEntries: Record<string, string> = {}): Storage {
  const store = new Map<string, string>(Object.entries(initialEntries));
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

function setupBrowserStubs(initialEntries: Record<string, string> = {}): Storage {
  const storage = createMemoryStorage(initialEntries);
  vi.stubGlobal('window', {
    localStorage: storage,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  vi.stubGlobal('navigator', {});
  vi.stubGlobal('indexedDB', undefined);
  return storage;
}

describe('Astronaut Rank and Praise Speech', () => {
  it('computes rank tiers and next milestones across all badge thresholds', () => {
    const cases = [
      {
        unlocked: 0,
        total: 28,
        expectedLevel: 1,
        expectedTitleZh: '见习小宇航员',
        expectedTitleEn: 'Junior Cadet',
        expectedNextBadges: 5,
        expectedNextTitleZh: '火箭小飞手',
      },
      {
        unlocked: 4,
        total: 28,
        expectedLevel: 1,
        expectedTitleZh: '见习小宇航员',
        expectedTitleEn: 'Junior Cadet',
        expectedNextBadges: 5,
        expectedNextTitleZh: '火箭小飞手',
      },
      {
        unlocked: 5,
        total: 28,
        expectedLevel: 2,
        expectedTitleZh: '火箭小飞手',
        expectedTitleEn: 'Rocket Pilot',
        expectedNextBadges: 14,
        expectedNextTitleZh: '星际小舰长',
      },
      {
        unlocked: 13,
        total: 28,
        expectedLevel: 2,
        expectedTitleZh: '火箭小飞手',
        expectedTitleEn: 'Rocket Pilot',
        expectedNextBadges: 14,
        expectedNextTitleZh: '星际小舰长',
      },
      {
        unlocked: 14,
        total: 28,
        expectedLevel: 3,
        expectedTitleZh: '星际小舰长',
        expectedTitleEn: 'Star Captain',
        expectedNextBadges: 24,
        expectedNextTitleZh: '银河传奇指挥官',
      },
      {
        unlocked: 23,
        total: 28,
        expectedLevel: 3,
        expectedTitleZh: '星际小舰长',
        expectedTitleEn: 'Star Captain',
        expectedNextBadges: 24,
        expectedNextTitleZh: '银河传奇指挥官',
      },
      {
        unlocked: 24,
        total: 28,
        expectedLevel: 4,
        expectedTitleZh: '银河传奇指挥官',
        expectedTitleEn: 'Galaxy Commander',
        expectedNextBadges: null,
        expectedNextTitleZh: null,
      },
      {
        unlocked: 28,
        total: 28,
        expectedLevel: 4,
        expectedTitleZh: '银河传奇指挥官',
        expectedTitleEn: 'Galaxy Commander',
        expectedNextBadges: null,
        expectedNextTitleZh: null,
      },
    ] as const;

    for (const item of cases) {
      const rank = getAstronautRank(item.unlocked, item.total);
      expect(rank.level).toBe(item.expectedLevel);
      expect(rank.titleZh).toBe(item.expectedTitleZh);
      expect(rank.titleEn).toBe(item.expectedTitleEn);
      expect(rank.nextRankBadges).toBe(item.expectedNextBadges);
      expect(rank.nextTitleZh).toBe(item.expectedNextTitleZh);
    }

    // 异常输入兜底：负数钳制为 0，超过总数钳制为 total
    expect(getAstronautRank(-3, 28).level).toBe(1);
    expect(getAstronautRank(99, 28).level).toBe(4);
    expect(getAstronautRank(2, 4).nextRankBadges).toBeNull();
    expect(getAstronautRank(2, 4).nextTitleZh).toBeNull();
  });

  it('builds non-empty rank praise speeches without forbidden dash patterns', () => {
    const samples: Array<[number, number, number]> = [
      [0, 28, 0],
      [4, 28, 3],
      [5, 28, 8],
      [14, 28, 15],
      [24, 28, 25],
      [28, 28, 42],
    ];

    for (const [unlocked, total, reads] of samples) {
      const speech = buildRankPraiseSpeech(unlocked, total, reads);
      expect(speech.trim().length).toBeGreaterThan(0);
      expect(FORBIDDEN_DASH_PATTERN.test(speech)).toBe(false);
    }

    expect(buildRankPraiseSpeech(0, 28, 0)).toContain('见习小宇航员');
    expect(buildRankPraiseSpeech(24, 28, 12)).toContain('银河传奇指挥官');
    expect(buildRankPraiseSpeech(28, 28, 42)).toContain('28');
    expect(buildRankPraiseSpeech(28, 28, 42)).toContain('42');
  });
});

describe('Explorer Progress Service (Node Storage Stub)', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('unlocks rocket, solar, and galaxy badges and persists them to localStorage', async () => {
    const storage = setupBrowserStubs();
    const { progressService } = await import('../services/progressService');

    const listener = vi.fn();
    const unsubscribe = progressService.subscribe(listener);

    const rocketBadge: UnlockBadgeInput = {
      id: 'launch-rocket',
      project: 'rocket',
      zh: '运载火箭',
      pinyin: 'yùn zài huǒ jiàn',
      en: 'Rocket',
      color: '#F97316',
    };
    const solarBadge: UnlockBadgeInput = {
      id: 'earth',
      project: 'solar',
      zh: '地球',
      pinyin: 'dì qiú',
      en: 'Earth',
      color: '#38BDF8',
    };
    const galaxyBadge: UnlockBadgeInput = {
      id: 'black-hole',
      project: 'galaxy',
      zh: '银心大黑洞',
      pinyin: 'yín xīn dà hēi dòng',
      en: 'Black Hole',
      color: '#A855F7',
    };

    progressService.unlockBadge(rocketBadge);
    progressService.unlockBadge(solarBadge);
    progressService.unlockBadge(galaxyBadge);
    // 重复解锁同配置徽章应幂等，不触发多余变更
    progressService.unlockBadge(rocketBadge);

    expect(listener).toHaveBeenCalledTimes(3);
    const state = progressService.getState();
    expect(Object.keys(state.badges)).toHaveLength(3);
    expect(state.badges['launch-rocket'].project).toBe('rocket');
    expect(state.badges.earth.project).toBe('solar');
    expect(state.badges['black-hole'].project).toBe('galaxy');
    expect(state.badges['launch-rocket'].learnedEnCount).toBe(0);

    const raw = storage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    const saved = JSON.parse(raw ?? '{}') as { badges: Record<string, { project: string }> };
    expect(saved.badges['launch-rocket'].project).toBe('rocket');
    expect(saved.badges.earth.project).toBe('solar');
    expect(saved.badges['black-hole'].project).toBe('galaxy');

    unsubscribe();
  });

  it('records English reads for unlocked badges and unlocks new badges directly', async () => {
    setupBrowserStubs();
    const { progressService } = await import('../services/progressService');

    const spacesuitBadge: UnlockBadgeInput = {
      id: 'spacesuit',
      project: 'rocket',
      zh: '宇航服',
      pinyin: 'yǔ háng fú',
      en: 'Spacesuit',
      color: '#E2E8F0',
    };

    // 直接传入完整对象：自动解锁并记 1 次跟读
    progressService.recordEnglishRead(spacesuitBadge);
    // 对已解锁徽章按 ID 累计
    progressService.recordEnglishRead('spacesuit');
    // 未解锁徽章仅传 ID：仅增加总跟读数，不生成残缺徽章
    progressService.recordEnglishRead('non-existent-id');

    const state = progressService.getState();
    expect(state.totalEnglishReads).toBe(3);
    expect(state.badges.spacesuit).toBeDefined();
    expect(state.badges.spacesuit.project).toBe('rocket');
    expect(state.badges.spacesuit.learnedEnCount).toBe(2);
    expect(state.badges['non-existent-id']).toBeUndefined();
  });

  it('marks completed quizzes and clears all progress on resetProgress', async () => {
    const storage = setupBrowserStubs();
    const { progressService } = await import('../services/progressService');

    const listener = vi.fn();
    const unsubscribe = progressService.subscribe(listener);

    progressService.unlockBadge({
      id: 'mars',
      project: 'solar',
      zh: '火星',
      pinyin: 'huǒ xīng',
      en: 'Mars',
      color: '#EF4444',
    });
    progressService.recordEnglishRead('mars');
    progressService.markQuizCompleted('rocket-quiz-liftoff');
    progressService.markQuizCompleted('rocket-quiz-liftoff');
    progressService.markQuizCompleted('');

    expect(progressService.getState().completedQuizzes).toEqual({
      'rocket-quiz-liftoff': true,
    });
    expect(listener).toHaveBeenCalledTimes(3);

    progressService.resetProgress();

    const resetState = progressService.getState();
    expect(resetState.badges).toEqual({});
    expect(resetState.totalEnglishReads).toBe(0);
    expect(resetState.completedQuizzes).toEqual({});

    const persisted = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}') as {
      badges: Record<string, unknown>;
      totalEnglishReads: number;
      completedQuizzes: Record<string, boolean>;
    };
    expect(persisted).toEqual({
      badges: {},
      totalEnglishReads: 0,
      completedQuizzes: {},
    });

    unsubscribe();
  });

  it('recovers gracefully from corrupted JSON and malformed persisted entries', async () => {
    setupBrowserStubs({
      [STORAGE_KEY]: '{not-valid-json',
    });
    const brokenModule = await import('../services/progressService');
    expect(brokenModule.progressService.getState()).toEqual({
      badges: {},
      totalEnglishReads: 0,
      completedQuizzes: {},
    });

    brokenModule.progressService.markQuizCompleted('galaxy-quiz-1');
    expect(brokenModule.progressService.getState().completedQuizzes['galaxy-quiz-1']).toBe(true);

    // 部分损坏的 JSON：应剔除非法徽章与非法计数，保留合法数据
    vi.resetModules();
    vi.unstubAllGlobals();
    setupBrowserStubs({
      [STORAGE_KEY]: JSON.stringify({
        badges: {
          validRocket: {
            id: 'launch-rocket',
            project: 'rocket',
            zh: '运载火箭',
            pinyin: 'yùn zài huǒ jiàn',
            en: 'Rocket',
            color: '#F97316',
            learnedEnCount: 2,
            unlockedAt: 1700000000000,
          },
          badProject: {
            id: 'x',
            project: 'unknown',
            zh: '坏',
            pinyin: 'huai',
            en: 'Bad',
            color: '#000',
            learnedEnCount: 1,
            unlockedAt: 1,
          },
          missingNumber: {
            id: 'y',
            project: 'solar',
            zh: '坏2',
            pinyin: 'huai',
            en: 'Bad2',
            color: '#000',
            learnedEnCount: 'two',
            unlockedAt: 1,
          },
        },
        totalEnglishReads: -8,
        completedQuizzes: {
          q1: true,
          q2: 'yes',
        },
      }),
    });

    const partialModule = await import('../services/progressService');
    const partialState = partialModule.progressService.getState();
    expect(Object.keys(partialState.badges)).toEqual(['validRocket']);
    expect(partialState.totalEnglishReads).toBe(0);
    expect(partialState.completedQuizzes).toEqual({ q1: true });
  });
});
