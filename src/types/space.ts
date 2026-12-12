export type ProjectId = 'home' | 'rocket' | 'solar' | 'galaxy';
export type SpaceModuleId = Exclude<ProjectId, 'home'>;

export interface ExplorationTarget {
  id: string;
  zh: string;
}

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
  project: SpaceModuleId;
  questionZh: string;
  targetId: string;
  options: string[];
  successSpeechZh: string;
}

export interface BadgeRecord {
  id: string;
  project: SpaceModuleId;
  zh: string;
  pinyin: string;
  en: string;
  color: string;
  learnedEnCount: number;
  unlockedAt: number;
}

export interface RocketStageStep {
  id: 'liftoff' | 'orbit' | 'landing' | 'return';
  stepNumber: number;
  titleZh: string;
  enWord: string;
  pinyin: string;
  analogyZh: string;
  cameraZone: 'pad' | 'orbit' | 'deep' | 'reentry';
  focusTargetId: string;
}

export interface RocketEquipment {
  id: string;
  zone: 'pad' | 'orbit' | 'deep' | 'reentry';
  term: BilingualTerm;
  shortTitle: string;
  storyZh: string;
  primaryColor: string;
  accentColor: string;
  position: { x: number; y: number };
  facts: [FunFactMetric, FunFactMetric, FunFactMetric];
  experiment: InteractiveActionSpec;
}

export interface GuideStepInfo {
  stepLabelZh: string;
  progressText: string;
  activeTargetId: string;
  awaitingAnswer?: boolean;
  action?: 'welcome' | 'repeat' | 'next' | 'restart';
}

export interface GuidedExplorerHandle {
  triggerGuidedStep: () => 'advanced' | 'finished';
}
