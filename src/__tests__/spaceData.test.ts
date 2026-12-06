import { describe, expect, it } from 'vitest';
import { SOLAR_BODIES, SOLAR_QUIZZES } from '../projects/solar/SolarExplorer';
import {
  GALAXY_LANDMARKS,
  GALAXY_SCALE_STEPS,
  GALAXY_QUIZZES,
} from '../projects/galaxy/GalaxyExplorer';

const FORBIDDEN_DASH_PATTERN = /—| - /;

function collectStrings(value: unknown, path = 'root'): Array<{ path: string; text: string }> {
  if (typeof value === 'string') {
    return [{ path, text: value }];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectStrings(item, `${path}[${index}]`));
  }
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, val]) =>
      collectStrings(val, `${path}.${key}`)
    );
  }
  return [];
}

function assertNonEmptyStrings(value: unknown, context: string): void {
  const strings = collectStrings(value, context);
  expect(strings.length).toBeGreaterThan(0);
  for (const { path, text } of strings) {
    expect(text.trim().length, `${path} should be non-empty`).toBeGreaterThan(0);
    expect(
      FORBIDDEN_DASH_PATTERN.test(text),
      `${path} contains forbidden dash pattern: "${text}"`
    ).toBe(false);
  }
}

describe('Space Exploration Data Integrity', () => {
  it('validates SOLAR_BODIES has 12 unique entries with complete bilingual content', () => {
    expect(SOLAR_BODIES).toHaveLength(12);
    const ids = new Set<string>();

    for (const body of SOLAR_BODIES) {
      expect(ids.has(body.id), `Duplicate solar body id: ${body.id}`).toBe(false);
      ids.add(body.id);

      expect(body.facts).toHaveLength(3);
      expect(body.radiusPx).toBeGreaterThan(0);
      expect(body.jumpMultiplier).toBeGreaterThan(0);
      assertNonEmptyStrings(body, `SOLAR_BODIES.${body.id}`);
    }
  });

  it('validates GALAXY_LANDMARKS has 8 unique entries with complete bilingual content', () => {
    expect(GALAXY_LANDMARKS).toHaveLength(8);
    const ids = new Set<string>();

    for (const landmark of GALAXY_LANDMARKS) {
      expect(ids.has(landmark.id), `Duplicate galaxy landmark id: ${landmark.id}`).toBe(false);
      ids.add(landmark.id);

      expect(landmark.facts).toHaveLength(3);
      expect(typeof landmark.position.x).toBe('number');
      expect(typeof landmark.position.y).toBe('number');
      assertNonEmptyStrings(landmark, `GALAXY_LANDMARKS.${landmark.id}`);
    }
  });

  it('validates GALAXY_SCALE_STEPS has 4 ordered scale steps', () => {
    expect(GALAXY_SCALE_STEPS).toHaveLength(4);
    const ids = new Set<string>();

    GALAXY_SCALE_STEPS.forEach((step, index) => {
      expect(ids.has(step.id), `Duplicate scale step id: ${step.id}`).toBe(false);
      ids.add(step.id);
      expect(step.stepNumber).toBe(index + 1);
      expect(step.cameraZoom).toBeGreaterThan(0);
      assertNonEmptyStrings(step, `GALAXY_SCALE_STEPS.${step.id}`);
    });
  });

  it('validates SOLAR_QUIZZES has 6 valid items referencing SOLAR_BODIES', () => {
    expect(SOLAR_QUIZZES).toHaveLength(6);
    const bodyIds = new Set(SOLAR_BODIES.map((body) => body.id));
    const quizIds = new Set<string>();

    for (const quiz of SOLAR_QUIZZES) {
      expect(quizIds.has(quiz.id), `Duplicate solar quiz id: ${quiz.id}`).toBe(false);
      quizIds.add(quiz.id);
      expect(quiz.project).toBe('solar');
      expect(bodyIds.has(quiz.targetId), `Invalid targetId: ${quiz.targetId}`).toBe(true);
      expect(quiz.options.length).toBeGreaterThanOrEqual(2);
      expect(quiz.options).toContain(quiz.targetId);
      for (const optionId of quiz.options) {
        expect(bodyIds.has(optionId), `Invalid optionId: ${optionId}`).toBe(true);
      }
      assertNonEmptyStrings(quiz, `SOLAR_QUIZZES.${quiz.id}`);
    }
  });

  it('validates GALAXY_QUIZZES has 6 valid items referencing GALAXY_LANDMARKS', () => {
    expect(GALAXY_QUIZZES).toHaveLength(6);
    const landmarkIds = new Set(GALAXY_LANDMARKS.map((landmark) => landmark.id));
    const quizIds = new Set<string>();

    for (const quiz of GALAXY_QUIZZES) {
      expect(quizIds.has(quiz.id), `Duplicate galaxy quiz id: ${quiz.id}`).toBe(false);
      quizIds.add(quiz.id);
      expect(quiz.project).toBe('galaxy');
      expect(landmarkIds.has(quiz.targetId), `Invalid targetId: ${quiz.targetId}`).toBe(true);
      expect(quiz.options.length).toBeGreaterThanOrEqual(2);
      expect(quiz.options).toContain(quiz.targetId);
      for (const optionId of quiz.options) {
        expect(landmarkIds.has(optionId), `Invalid optionId: ${optionId}`).toBe(true);
      }
      assertNonEmptyStrings(quiz, `GALAXY_QUIZZES.${quiz.id}`);
    }
  });
});
