import { describe, expect, it, vi } from 'vitest';
import { ROCKET_QUIZZES } from '../projects/rocket/rocketData';
import { GALAXY_QUIZZES } from '../projects/galaxy/galaxyData';
import { SOLAR_QUIZZES } from '../projects/solar/solarData';
import { getQuizGuide, shuffleOptions } from '../utils/quiz';

describe('寻宝选项与领航', () => {
  it('打乱顺序时保留每个选项，也不改变原题', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      for (const quiz of [...ROCKET_QUIZZES, ...SOLAR_QUIZZES, ...GALAXY_QUIZZES]) {
        const original = [...quiz.options];
        const result = shuffleOptions(quiz.options);
        expect(result).not.toEqual(original);
        expect(quiz.options).toEqual(original);
        expect(result.sort()).toEqual(original.sort());
      }
    } finally {
      random.mockRestore();
    }
  });

  for (const quizzes of [ROCKET_QUIZZES, SOLAR_QUIZZES, GALAXY_QUIZZES]) {
    it(`${quizzes[0].project} 等待作答和重试，最后一题答对才可重开`, () => {
      quizzes.forEach((_, index) => {
        for (const status of ['idle', 'wrong'] as const) {
          expect(getQuizGuide(quizzes, index, status)).toMatchObject({
            action: 'repeat',
            awaitingAnswer: true,
          });
        }
        const solved = getQuizGuide(quizzes, index, 'correct');
        expect(solved.awaitingAnswer).toBeFalsy();
        expect(solved.action).toBe(index === quizzes.length - 1 ? 'restart' : 'next');
      });
    });
  }
});
