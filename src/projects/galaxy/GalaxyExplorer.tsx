import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { audioService, type SoundEffectType } from '../../services/audioService';
import {
  progressService,
  useExplorerProgress,
} from '../../services/progressService';
import type {
  ExplorationTarget,
  GalaxyLandmark,
  GuideStepInfo,
  GuidedExplorerHandle,
  ScaleStep,
  SpaceQuizItem,
} from '../../types/space';
import { GalaxyCanvas } from './GalaxyCanvas';
import { GalaxyPanel, type GalaxyPanelGuideTarget } from './GalaxyPanel';
import { GalaxyScaleBar } from './GalaxyScaleBar';
import {
  GALAXY_LANDMARKS,
  GALAXY_QUIZZES,
  GALAXY_SCALE_STEPS,
} from './galaxyData';
import './galaxy.css';

export interface GalaxyExplorerProps {
  passportTarget?: ExplorationTarget | null;
  onBackHome?: () => void;
  onSwitchToSolar?: () => void;
  guideRef?: React.Ref<GuidedExplorerHandle>;
  onGuideStepChange?: (info: GuideStepInfo) => void;
}

export {
  GALAXY_LANDMARKS,
  GALAXY_SCALE_STEPS,
  GALAXY_QUIZZES,
} from './galaxyData';
export {
  GalaxyLandmarkIcon,
  type GalaxyLandmarkIconProps,
} from './GalaxyLandmarkIcon';

const EXPERIMENT_SFX_MAP: Record<string, SoundEffectType> = {
  'black-hole': 'blackhole',
  pulsar: 'pulsar',
  nebula: 'nebula',
  supernova: 'celebrate',
};

const LANDMARK_TOUR_ORDER: string[] = [
  'orion-arm',
  'black-hole',
  'nebula',
  'spiral-arms',
  'star-cluster',
  'supernova',
  'pulsar',
  'andromeda',
];

const LANDMARK_ACTIVITIES = ['speak-story', 'speak-follow', 'experiment'] as const;
type LandmarkActivity = typeof LANDMARK_ACTIVITIES[number];
type LandmarkActivities = Partial<Record<LandmarkActivity, true>>;

const SCALE_GUIDE_HINTS: Record<ScaleStep['id'], string> = {
  earth: '点击「地球家园」缩小看看我们的蓝色小水珠',
  'solar-system': '点击「太阳系大家庭」拉远看大操场上的小盘子',
  'orion-arm': '点击「猎户座旋臂街区」看看我们住哪条闪亮街道',
  'milky-way': '点击「银河系超级大风车」飞出银河看全貌',
};

function getTourIndexForLandmark(landmarkId: string): number {
  const idx = LANDMARK_TOUR_ORDER.indexOf(landmarkId);
  return idx >= 0 ? idx : 0;
}

export function GalaxyExplorer({
  passportTarget,
  onBackHome,
  onSwitchToSolar,
  guideRef,
  onGuideStepChange,
}: GalaxyExplorerProps): React.JSX.Element {
  const progress = useExplorerProgress();

  const [activeScaleId, setActiveScaleId] =
    useState<ScaleStep['id']>('milky-way');
  const [scaleSelectionCount, setScaleSelectionCount] = useState(0);
  const [selectedLandmarkId, setSelectedLandmarkId] =
    useState<string>('orion-arm');
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [activeExperimentId, setActiveExperimentId] = useState<string | null>(
    null
  );
  const [experimentTriggerTick, setExperimentTriggerTick] = useState<number>(0);

  const [panelMode, setPanelMode] = useState<'explore' | 'quiz'>('explore');
  const [currentQuizIndex, setCurrentQuizIndex] = useState<number>(0);
  const [quizStatus, setQuizStatus] = useState<'idle' | 'correct' | 'wrong'>(
    'idle'
  );
  const [quizMessage, setQuizMessage] = useState<string>('');
  const [quizFeedback, setQuizFeedback] = useState<{
    targetId: string;
    correct: boolean;
    nonce: number;
  } | null>(null);
  const [quizSelectedOptionId, setQuizSelectedOptionId] = useState<
    string | null
  >(null);

  // 先看尺度，再完成各站的故事、跟读和实验。手动换站保留每站的进度。
  const [guidePhase, setGuidePhase] = useState<'scale' | 'landmarks'>('scale');
  const [scaleGuideIndex, setScaleGuideIndex] = useState<number>(0);
  const [landmarkActivities, setLandmarkActivities] = useState<Record<string, LandmarkActivities>>({});

  const experimentTimerRef = useRef<number | null>(null);
  const celebrateTimerRef = useRef<number | null>(null);
  const lastReportedGuideRef = useRef<string>('');
  const onGuideStepChangeRef = useRef(onGuideStepChange);
  onGuideStepChangeRef.current = onGuideStepChange;

  const activeScaleStep = useMemo(() => {
    return (
      GALAXY_SCALE_STEPS.find((step) => step.id === activeScaleId) ??
      GALAXY_SCALE_STEPS[GALAXY_SCALE_STEPS.length - 1]
    );
  }, [activeScaleId]);

  const selectedLandmark = useMemo(() => {
    return (
      GALAXY_LANDMARKS.find((item) => item.id === selectedLandmarkId) ??
      GALAXY_LANDMARKS[0]
    );
  }, [selectedLandmarkId]);

  const tourIndex = getTourIndexForLandmark(selectedLandmarkId);
  const pendingActivity = LANDMARK_ACTIVITIES.find(
    (activity) => !landmarkActivities[selectedLandmarkId]?.[activity]
  );
  const nextLandmarkId = LANDMARK_TOUR_ORDER.slice(tourIndex + 1)
    .concat(LANDMARK_TOUR_ORDER.slice(0, tourIndex))
    .find((id) => LANDMARK_ACTIVITIES.some((activity) => !landmarkActivities[id]?.[activity]));
  const nextLandmark = GALAXY_LANDMARKS.find((landmark) => landmark.id === nextLandmarkId);

  const recordActivity = useCallback((id: string, activity: LandmarkActivity) => {
    setLandmarkActivities((previous) => previous[id]?.[activity] ? previous : {
      ...previous,
      [id]: { ...previous[id], [activity]: true },
    });
  }, []);

  const unlockedBadgeIds = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const landmark of GALAXY_LANDMARKS) {
      if (progress.badges[landmark.id]) {
        map[landmark.id] = true;
      }
    }
    return map;
  }, [progress.badges]);

  const unlockLandmarkBadge = useCallback((landmark: GalaxyLandmark) => {
    progressService.unlockBadge({
      id: landmark.id,
      project: 'galaxy',
      zh: landmark.term.zh,
      pinyin: landmark.term.pinyin,
      en: landmark.term.en,
      color: landmark.color,
    });
  }, []);

  // 初次进入银河探索舱时默认点亮太阳系家园徽章
  useEffect(() => {
    const homeLandmark = GALAXY_LANDMARKS.find((item) => item.id === 'orion-arm');
    if (homeLandmark) {
      unlockLandmarkBadge(homeLandmark);
    }
    return () => {
      if (experimentTimerRef.current !== null) {
        window.clearTimeout(experimentTimerRef.current);
      }
      if (celebrateTimerRef.current !== null) {
        window.clearTimeout(celebrateTimerRef.current);
      }
      audioService.stopSpeech();
    };
  }, [unlockLandmarkBadge]);

  const selectAndSyncLandmark = useCallback(
    (landmarkId: string, options?: { silent?: boolean }) => {
      const landmark = GALAXY_LANDMARKS.find((item) => item.id === landmarkId);
      if (!landmark) {
        return;
      }
      setSelectedLandmarkId(landmarkId);
      unlockLandmarkBadge(landmark);
      setGuidePhase('landmarks');
      if (!options?.silent) {
        audioService.playSfx('select');
      }
    },
    [unlockLandmarkBadge]
  );

  useEffect(() => {
    if (!passportTarget) return;
    setPanelMode('explore');
    setQuizFeedback(null);
    selectAndSyncLandmark(passportTarget.id, { silent: true });
  }, [passportTarget, selectAndSyncLandmark]);

  const handleSelectLandmark = useCallback(
    (landmarkId: string) => {
      selectAndSyncLandmark(landmarkId);
    },
    [selectAndSyncLandmark]
  );

  const handleSubmitQuizAnswer = useCallback(
    (optionId: string) => {
      const currentQuiz = GALAXY_QUIZZES[currentQuizIndex] ?? GALAXY_QUIZZES[0];
      if (!currentQuiz || quizStatus === 'correct') {
        return;
      }
      const targetLandmark = GALAXY_LANDMARKS.find(
        (item) => item.id === currentQuiz.targetId
      );
      const pickedLandmark = GALAXY_LANDMARKS.find(
        (item) => item.id === optionId
      );

      setQuizSelectedOptionId(optionId);
      if (optionId === currentQuiz.targetId) {
        setQuizStatus('correct');
        setQuizMessage(currentQuiz.successSpeechZh);
        setQuizFeedback((prev) => ({
          targetId: optionId,
          correct: true,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
        progressService.markQuizCompleted(currentQuiz.id);
        if (targetLandmark) {
          setSelectedLandmarkId(targetLandmark.id);
          unlockLandmarkBadge(targetLandmark);
        }
        audioService.playSfx('quizRight');
        if (celebrateTimerRef.current !== null) {
          window.clearTimeout(celebrateTimerRef.current);
        }
        celebrateTimerRef.current = window.setTimeout(() => {
          audioService.playSfx('celebrate');
          celebrateTimerRef.current = null;
        }, 180);
        audioService.speakZh(currentQuiz.successSpeechZh);
      } else {
        setQuizStatus('wrong');
        const hintMsg = `你点的是${pickedLandmark?.term.zh ?? '这个奇观'}哦，再找一找提示：${
          targetLandmark?.shortTitle ?? '去星图上看一看吧'
        }！`;
        setQuizMessage(hintMsg);
        setQuizFeedback((prev) => ({
          targetId: optionId,
          correct: false,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
        audioService.playSfx('quizTryAgain');
        audioService.speakZh(hintMsg);
      }
    },
    [currentQuizIndex, quizStatus, unlockLandmarkBadge]
  );

  const handleCanvasLandmarkClick = useCallback(
    (landmarkId: string) => {
      if (panelMode === 'quiz' && quizStatus !== 'correct') {
        handleSubmitQuizAnswer(landmarkId);
        return;
      }
      selectAndSyncLandmark(landmarkId);
    },
    [handleSubmitQuizAnswer, panelMode, quizStatus, selectAndSyncLandmark]
  );

  const handleSelectScaleStep = useCallback(
    (step: ScaleStep) => {
      setActiveScaleId(step.id);
      setScaleSelectionCount((count) => count + 1);
      if (step.focusTargetId) {
        const target = GALAXY_LANDMARKS.find(
          (item) => item.id === step.focusTargetId
        );
        if (target) {
          setSelectedLandmarkId(target.id);
          unlockLandmarkBadge(target);
        }
      }
      audioService.playSfx('rocket');
      audioService.speakZh(step.analogyZh);

      const stepIdx = GALAXY_SCALE_STEPS.findIndex((s) => s.id === step.id);
      if (stepIdx >= 0 && stepIdx < GALAXY_SCALE_STEPS.length - 1) {
        setGuidePhase('scale');
        setScaleGuideIndex(stepIdx + 1);
      } else {
        const firstLandmarkId = LANDMARK_TOUR_ORDER[0];
        const firstLandmark = GALAXY_LANDMARKS.find(
          (item) => item.id === firstLandmarkId
        );
        if (firstLandmark) {
          setSelectedLandmarkId(firstLandmark.id);
          unlockLandmarkBadge(firstLandmark);
        }
        setGuidePhase('landmarks');
      }
    },
    [unlockLandmarkBadge]
  );

  const handleSpeakAnalogy = useCallback((step: ScaleStep) => {
    audioService.playSfx('tap');
    audioService.speakZh(step.analogyZh);
  }, []);

  const handleTogglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
    audioService.playSfx('tap');
  }, []);

  const handleRunExperiment = useCallback(
    (landmark: GalaxyLandmark) => {
      if (experimentTimerRef.current !== null) {
        window.clearTimeout(experimentTimerRef.current);
      }
      setActiveExperimentId(landmark.experiment.id);
      setExperimentTriggerTick((prev) => prev + 1);
      const sfx = EXPERIMENT_SFX_MAP[landmark.id] ?? 'sparkle';
      audioService.playSfx(sfx);
      audioService.speakZh(landmark.experiment.activeHint);

      setGuidePhase('landmarks');
      recordActivity(landmark.id, 'experiment');

      experimentTimerRef.current = window.setTimeout(() => {
        setActiveExperimentId(null);
        experimentTimerRef.current = null;
      }, 6500);
    },
    [recordActivity]
  );

  const handleBilingualAction = useCallback(
    (action: 'speak-story' | 'speak-en' | 'speak-follow') => {
      setGuidePhase('landmarks');
      if (action !== 'speak-en') {
        recordActivity(selectedLandmarkId, action);
      }
    },
    [recordActivity, selectedLandmarkId]
  );

  const handlePlayPulseTick = useCallback(() => {
    audioService.playSfx('pulsar');
  }, []);

  const handleChangePanelMode = useCallback((mode: 'explore' | 'quiz') => {
    setPanelMode(mode);
    setQuizFeedback(null);
    if (celebrateTimerRef.current !== null) {
      window.clearTimeout(celebrateTimerRef.current);
      celebrateTimerRef.current = null;
    }
    audioService.playSfx('tap');
    if (mode === 'quiz') {
      if (experimentTimerRef.current !== null) {
        window.clearTimeout(experimentTimerRef.current);
        experimentTimerRef.current = null;
      }
      setActiveExperimentId(null);
      const quiz = GALAXY_QUIZZES[currentQuizIndex] ?? GALAXY_QUIZZES[0];
      if (quiz) {
        audioService.speakZh(quiz.questionZh);
      }
    }
  }, [currentQuizIndex]);

  const handleSpeakQuiz = useCallback((quiz: SpaceQuizItem) => {
    audioService.playSfx('tap');
    audioService.speakZh(quiz.questionZh);
  }, []);

  const handleNextQuiz = useCallback(() => {
    if (celebrateTimerRef.current !== null) {
      window.clearTimeout(celebrateTimerRef.current);
      celebrateTimerRef.current = null;
    }
    const nextIdx = Math.min(GALAXY_QUIZZES.length - 1, currentQuizIndex + 1);
    setCurrentQuizIndex(nextIdx);
    setQuizStatus('idle');
    setQuizMessage('');
    setQuizFeedback(null);
    setQuizSelectedOptionId(null);
    audioService.playSfx('tap');
    const nextQuiz = GALAXY_QUIZZES[nextIdx];
    if (nextQuiz) {
      audioService.speakZh(nextQuiz.questionZh);
    }
  }, [currentQuizIndex]);

  const handleRestartQuizzes = useCallback(() => {
    if (celebrateTimerRef.current !== null) {
      window.clearTimeout(celebrateTimerRef.current);
      celebrateTimerRef.current = null;
    }
    setCurrentQuizIndex(0);
    setQuizStatus('idle');
    setQuizMessage('');
    setQuizFeedback(null);
    setQuizSelectedOptionId(null);
    audioService.playSfx('tap');
    const firstQuiz = GALAXY_QUIZZES[0];
    if (firstQuiz) {
      audioService.speakZh(firstQuiz.questionZh);
    }
  }, []);

  // 计算当前界面引导信息与高亮目标
  const currentGuide = useMemo<{
    info: GuideStepInfo;
    scaleGuideId: ScaleStep['id'] | null;
    panelGuideTarget: GalaxyPanelGuideTarget;
  }>(() => {
    if (panelMode === 'quiz') {
      const currentQuiz = GALAXY_QUIZZES[currentQuizIndex] ?? GALAXY_QUIZZES[0];
      const progressText = `银河寻宝 · 第 ${currentQuizIndex + 1}/${GALAXY_QUIZZES.length} 题`;
      if (quizStatus === 'correct') {
        const isLastQuiz = currentQuizIndex >= GALAXY_QUIZZES.length - 1;
        if (isLastQuiz) {
          return {
            info: {
              progressText,
              stepLabelZh: '寻宝通关啦！点击「再玩一轮」重新挑战',
              activeTargetId: 'galaxy-quiz-restart',
            },
            scaleGuideId: null,
            panelGuideTarget: { kind: 'quiz-restart' },
          };
        }
        return {
          info: {
            progressText,
            stepLabelZh: '答对啦！点击「下一题」继续寻宝',
            activeTargetId: 'galaxy-quiz-next',
          },
          scaleGuideId: null,
          panelGuideTarget: { kind: 'quiz-next' },
        };
      }
      return {
        info: {
          progressText,
          stepLabelZh: `先听题目「${currentQuiz.questionZh.slice(0, 12)}…」，再找出答案`,
          activeTargetId: `galaxy-quiz-speak-${currentQuiz.id}`,
          awaitingAnswer: true,
        },
        scaleGuideId: null,
        panelGuideTarget: { kind: 'quiz-speak' },
      };
    }

    if (guidePhase === 'scale') {
      const step =
        GALAXY_SCALE_STEPS[scaleGuideIndex] ?? GALAXY_SCALE_STEPS[0];
      return {
        info: {
          progressText: `穿越银河系 · 宇宙尺码 (${scaleGuideIndex + 1}/${GALAXY_SCALE_STEPS.length})`,
          stepLabelZh: SCALE_GUIDE_HINTS[step.id],
          activeTargetId: `galaxy-scale-${step.id}`,
        },
        scaleGuideId: step.id,
        panelGuideTarget: null,
      };
    }

    const landmark = selectedLandmark;
    const progressText = `穿越银河系 · ${landmark.term.zh} (${tourIndex + 1}/${LANDMARK_TOUR_ORDER.length})`;

    if (pendingActivity === 'speak-story') {
      return {
        info: {
          progressText,
          stepLabelZh: `听「${landmark.term.zh}」讲中文故事`,
          activeTargetId: `galaxy-${landmark.id}-speak-story`,
        },
        scaleGuideId: null,
        panelGuideTarget: { kind: 'bilingual', action: 'speak-story' },
      };
    }
    if (pendingActivity === 'speak-follow') {
      return {
        info: {
          progressText,
          stepLabelZh: `跟我慢速念英文 ${landmark.term.en}`,
          activeTargetId: `galaxy-${landmark.id}-speak-follow`,
        },
        scaleGuideId: null,
        panelGuideTarget: { kind: 'bilingual', action: 'speak-follow' },
      };
    }
    if (pendingActivity === 'experiment') {
      return {
        info: {
          progressText,
          stepLabelZh: `动手小实验：${landmark.experiment.buttonLabel}`,
          activeTargetId: `galaxy-${landmark.id}-experiment`,
        },
        scaleGuideId: null,
        panelGuideTarget: { kind: 'experiment' },
      };
    }

    if (!nextLandmark) {
      return {
        info: {
          progressText,
          stepLabelZh: '八大奇观探索完成！按空格打开太空护照领徽章',
          activeTargetId: 'galaxy-finish-tour',
        },
        scaleGuideId: null,
        panelGuideTarget: null,
      };
    }

    return {
      info: {
        progressText,
        stepLabelZh: `前往下一站：${nextLandmark.term.zh}`,
        activeTargetId: `galaxy-chip-${nextLandmark.id}`,
      },
      scaleGuideId: null,
      panelGuideTarget: { kind: 'landmark-chip', landmarkId: nextLandmark.id },
    };
  }, [
    currentQuizIndex,
    guidePhase,
    nextLandmark,
    panelMode,
    pendingActivity,
    quizStatus,
    scaleGuideIndex,
    selectedLandmark,
    tourIndex,
  ]);

  // 实时同步引导状态到外部壳层
  useEffect(() => {
    const serialized = JSON.stringify(currentGuide.info);
    if (lastReportedGuideRef.current !== serialized) {
      lastReportedGuideRef.current = serialized;
      onGuideStepChangeRef.current?.(currentGuide.info);
    }
  }, [currentGuide.info]);

  // 暴露给 Space 空格键与自动连读的一步一步领航推进器
  const triggerGuidedStep = useCallback((): 'advanced' | 'finished' => {
    if (panelMode === 'quiz') {
      const currentQuiz = GALAXY_QUIZZES[currentQuizIndex] ?? GALAXY_QUIZZES[0];
      if (quizStatus === 'correct') {
        if (currentQuizIndex >= GALAXY_QUIZZES.length - 1) {
          handleRestartQuizzes();
        } else {
          handleNextQuiz();
        }
      } else if (currentQuiz) {
        handleSpeakQuiz(currentQuiz);
      }
      return 'advanced';
    }

    if (guidePhase === 'scale') {
      const step =
        GALAXY_SCALE_STEPS[scaleGuideIndex] ?? GALAXY_SCALE_STEPS[0];
      handleSelectScaleStep(step);
      return 'advanced';
    }

    const landmark = selectedLandmark;

    if (pendingActivity === 'speak-story') {
      audioService.playSfx('tap');
      audioService.speakZh(
        `${landmark.term.zh}，${landmark.shortTitle}。${landmark.storyZh} ${landmark.term.memoryTip}`
      );
      recordActivity(landmark.id, 'speak-story');
      return 'advanced';
    }

    if (pendingActivity === 'speak-follow') {
      progressService.recordEnglishRead({
        id: landmark.id,
        project: 'galaxy',
        zh: landmark.term.zh,
        pinyin: landmark.term.pinyin,
        en: landmark.term.en,
        color: landmark.color,
      });
      audioService.playSfx('sparkle');
      audioService.speakFollowAlong(landmark.term.zh, landmark.term.en);
      recordActivity(landmark.id, 'speak-follow');
      return 'advanced';
    }

    if (pendingActivity === 'experiment') {
      handleRunExperiment(landmark);
      return 'advanced';
    }

    if (nextLandmark) {
      setSelectedLandmarkId(nextLandmark.id);
      unlockLandmarkBadge(nextLandmark);
      audioService.playSfx('select');
      audioService.speakZh(`下一站，飞去看看${nextLandmark.term.zh}！`);
      return 'advanced';
    }

    audioService.playSfx('celebrate');
    audioService.speakZh(
      '太棒啦！你已经探索完银河系八大奇观，快打开太空护照看看徽章吧！'
    );
    setGuidePhase('scale');
    setScaleGuideIndex(0);
    setLandmarkActivities({});
    return 'finished';
  }, [
    currentQuizIndex,
    guidePhase,
    handleNextQuiz,
    handleRestartQuizzes,
    handleRunExperiment,
    handleSelectScaleStep,
    handleSpeakQuiz,
    nextLandmark,
    panelMode,
    pendingActivity,
    quizStatus,
    recordActivity,
    scaleGuideIndex,
    selectedLandmark,
    unlockLandmarkBadge,
  ]);

  useImperativeHandle(
    guideRef,
    () => ({
      triggerGuidedStep,
    }),
    [triggerGuidedStep]
  );

  const unlockedCount = Object.keys(unlockedBadgeIds).length;

  return (
    <div className="galaxy-explorer">
      <header className="galaxy-subbar">
        <div className="galaxy-title-block">
          <h1 className="galaxy-hero-title" tabIndex={-1}>
            穿越银河系
          </h1>
          <p className="galaxy-hero-subtitle">
            在旋转大风车星海里寻找太阳系的家，点亮 {unlockedCount}/
            {GALAXY_LANDMARKS.length} 个奇观徽章
          </p>
        </div>

        {(onSwitchToSolar || onBackHome) && (
          <div className="galaxy-quick-links">
            {onSwitchToSolar && (
              <button
                type="button"
                className="galaxy-link-btn"
                onClick={onSwitchToSolar}
              >
                ☀️ 去太阳系看看
              </button>
            )}
            {onBackHome && (
              <button
                type="button"
                className="galaxy-link-btn"
                onClick={onBackHome}
              >
                🏠 回探索基地
              </button>
            )}
          </div>
        )}
      </header>

      <div className="galaxy-workspace">
        <div className="galaxy-stage-column">
          <GalaxyCanvas
            landmarks={GALAXY_LANDMARKS}
            selectedLandmarkId={selectedLandmarkId}
            activeScaleStep={activeScaleStep}
            scaleSelectionCount={scaleSelectionCount}
            isPaused={isPaused}
            onTogglePause={handleTogglePause}
            activeExperimentId={activeExperimentId}
            experimentTriggerTick={experimentTriggerTick}
            onSelectLandmark={handleCanvasLandmarkClick}
            onPlayPulseTick={handlePlayPulseTick}
            quizFeedback={quizFeedback}
            isQuizMode={panelMode === 'quiz'}
          />

          <GalaxyScaleBar
            steps={GALAXY_SCALE_STEPS}
            activeStepId={activeScaleStep.id}
            activeGuideScaleId={currentGuide.scaleGuideId}
            onSelectStep={handleSelectScaleStep}
            onSpeakAnalogy={handleSpeakAnalogy}
          />
        </div>

        <GalaxyPanel
          landmarks={GALAXY_LANDMARKS}
          selectedLandmark={selectedLandmark}
          unlockedBadgeIds={unlockedBadgeIds}
          activeExperimentId={activeExperimentId}
          guideTarget={currentGuide.panelGuideTarget}
          onBilingualAction={handleBilingualAction}
          onSelectLandmark={handleSelectLandmark}
          onRunExperiment={handleRunExperiment}
          quizzes={GALAXY_QUIZZES}
          panelMode={panelMode}
          onChangePanelMode={handleChangePanelMode}
          currentQuizIndex={currentQuizIndex}
          quizStatus={quizStatus}
          quizMessage={quizMessage}
          quizSelectedOptionId={quizSelectedOptionId}
          completedQuizIds={progress.completedQuizzes}
          onSpeakQuiz={handleSpeakQuiz}
          onSubmitQuizAnswer={handleSubmitQuizAnswer}
          onNextQuiz={handleNextQuiz}
          onRestartQuizzes={handleRestartQuizzes}
        />
      </div>
    </div>
  );
}
