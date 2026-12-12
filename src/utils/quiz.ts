import type { GuideStepInfo, SpaceQuizItem } from '../types/space';

// 在副本上洗牌，静态题库和其他玩家的顺序都不受影响。
export function shuffleOptions(options: readonly string[]): string[] {
  const shuffled = [...options];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function getQuizGuide(
  quizzes: readonly SpaceQuizItem[],
  index: number,
  status: 'idle' | 'correct' | 'wrong'
): GuideStepInfo {
  const quiz = quizzes[index];
  const moduleName = { rocket: '航天', solar: '太阳系', galaxy: '银河' }[quiz.project];
  const progressText = `${moduleName}寻宝 · 第 ${index + 1}/${quizzes.length} 题`;
  if (status !== 'correct') {
    return {
      progressText,
      stepLabelZh: status === 'wrong' ? '看看提示，再找一次吧！' : '听一听题目，在图上或选项里找答案',
      activeTargetId: `quiz-speak-${quiz.id}`,
      action: 'repeat',
      awaitingAnswer: true,
    };
  }

  const last = index === quizzes.length - 1;
  return {
    progressText,
    stepLabelZh: last ? '寻宝通关啦！再玩一轮，或继续探索吧！' : '答对啦！准备好下一题了吗？',
    activeTargetId: `quiz-next-${quiz.id}`,
    action: last ? 'restart' : 'next',
  };
}
