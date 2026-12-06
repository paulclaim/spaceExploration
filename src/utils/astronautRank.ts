export interface AstronautRankInfo {
  level: 1 | 2 | 3 | 4;
  icon: string;
  titleZh: string;
  titleEn: string;
  badgeColor: string;
  minBadges: number;
  nextRankBadges: number | null;
  nextTitleZh: string | null;
}

interface RankTier {
  level: 1 | 2 | 3 | 4;
  icon: string;
  titleZh: string;
  titleEn: string;
  badgeColor: string;
  minBadges: number;
}

const RANK_TIERS: RankTier[] = [
  {
    level: 1,
    icon: '🌱',
    titleZh: '见习小宇航员',
    titleEn: 'Junior Cadet',
    badgeColor: '#34D399',
    minBadges: 0,
  },
  {
    level: 2,
    icon: '🚀',
    titleZh: '火箭小飞手',
    titleEn: 'Rocket Pilot',
    badgeColor: '#FFB703',
    minBadges: 5,
  },
  {
    level: 3,
    icon: '🛸',
    titleZh: '星际小舰长',
    titleEn: 'Star Captain',
    badgeColor: '#38BDF8',
    minBadges: 14,
  },
  {
    level: 4,
    icon: '👑',
    titleZh: '银河传奇指挥官',
    titleEn: 'Galaxy Commander',
    badgeColor: '#C084FC',
    minBadges: 24,
  },
];

/**
 * 根据当前收集的太空徽章数量计算 5 岁小宇航员的晋升头衔。
 */
export function getAstronautRank(
  unlockedCount: number,
  totalBadges: number
): AstronautRankInfo {
  const safeTotal = Math.max(1, Math.floor(totalBadges));
  const safeUnlocked = Math.max(0, Math.min(safeTotal, Math.floor(unlockedCount)));

  let currentIndex = 0;
  for (let i = 0; i < RANK_TIERS.length; i += 1) {
    if (safeUnlocked >= RANK_TIERS[i].minBadges) {
      currentIndex = i;
    }
  }

  const currentTier = RANK_TIERS[currentIndex];
  const nextTier = RANK_TIERS[currentIndex + 1];

  return {
    ...currentTier,
    nextRankBadges:
      nextTier && nextTier.minBadges <= safeTotal ? nextTier.minBadges : null,
    nextTitleZh:
      nextTier && nextTier.minBadges <= safeTotal ? nextTier.titleZh : null,
  };
}

/**
 * 生成热情鼓励 5 岁小宇航员的嘉奖播报语（不含禁用破折号）。
 */
export function buildRankPraiseSpeech(
  unlockedCount: number,
  totalBadges: number,
  totalEnglishReads: number
): string {
  const safeTotal = Math.max(1, Math.floor(totalBadges));
  const safeUnlocked = Math.max(0, Math.min(safeTotal, Math.floor(unlockedCount)));
  const safeReads = Math.max(0, Math.floor(totalEnglishReads));
  const rank = getAstronautRank(safeUnlocked, safeTotal);

  if (safeUnlocked >= safeTotal) {
    return `哇！超级厉害！你已经集齐全部 ${safeTotal} 枚太空徽章，跟读英语 ${safeReads} 次，正式荣获${rank.titleZh}最高荣誉！`;
  }

  if (rank.nextRankBadges !== null && rank.nextTitleZh) {
    const remaining = Math.max(1, rank.nextRankBadges - safeUnlocked);
    return `太棒啦，${rank.titleZh}！你已经收集了 ${safeUnlocked} 枚太空徽章，再找到 ${remaining} 枚就能升级成${rank.nextTitleZh}啦！`;
  }

  return `太厉害了，${rank.titleZh}！你已经收集了 ${safeUnlocked} 枚太空徽章，跟读英语 ${safeReads} 次，继续冲向全宇宙吧！`;
}
