export type ProjectId = 'home' | 'solar' | 'galaxy';

export interface BilingualTerm {
  zh: string;
  pinyin: string;
  en: string;
  phonetic: string;
  memoryTip: string;
}

export interface FunFactMetric {
  label: string;
  value: string;
}

export interface InteractiveActionSpec {
  id: string;
  buttonLabel: string;
  activeHint: string;
}

export interface SolarBody {
  id: string;
  category: 'star' | 'planet' | 'moon' | 'dwarf' | 'comet';
  term: BilingualTerm;
  shortTitle: string;
  storyZh: string;
  primaryColor: string;
  accentColor: string;
  orbitRadiusRatio: number;
  radiusPx: number;
  orbitSpeed: number;
  jumpMultiplier: number;
  jumpNote: string;
  rocketTimeNote: string;
  facts: [FunFactMetric, FunFactMetric, FunFactMetric];
  experiment: InteractiveActionSpec;
}

export interface ScaleStep {
  id: 'earth' | 'solar-system' | 'orion-arm' | 'milky-way';
  stepNumber: number;
  titleZh: string;
  enWord: string;
  pinyin: string;
  analogyZh: string;
  cameraZoom: number;
  focusTargetId?: string;
}

export interface GalaxyLandmark {
  id: string;
  term: BilingualTerm;
  shortTitle: string;
  storyZh: string;
  position: { x: number; y: number };
  color: string;
  glowColor: string;
  isHome?: boolean;
  facts: [FunFactMetric, FunFactMetric, FunFactMetric];
  experiment: InteractiveActionSpec;
}

export interface SpaceQuizItem {
  id: string;
  project: 'solar' | 'galaxy';
  questionZh: string;
  targetId: string;
  options: string[];
  successSpeechZh: string;
}

export interface BadgeRecord {
  id: string;
  project: 'solar' | 'galaxy';
  zh: string;
  pinyin: string;
  en: string;
  color: string;
  learnedEnCount: number;
  unlockedAt: number;
}

export interface GuideStepInfo {
  stepLabelZh: string;
  progressText: string;
  activeTargetId: string;
  awaitingAnswer?: boolean;
}

export interface GuidedExplorerHandle {
  triggerGuidedStep: () => 'advanced' | 'finished';
}
