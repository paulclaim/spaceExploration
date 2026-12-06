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
  GuideStepInfo,
  GuidedExplorerHandle,
  RocketEquipment,
  RocketStageStep,
  SpaceQuizItem,
} from '../../types/space';
import { RocketCanvas } from './RocketCanvas';
import { RocketEquipIcon } from './RocketEquipIcon';
import {
  RocketLabPanel,
  type RocketPanelGuideTarget,
} from './RocketLabPanel';
import { RocketStageBar } from './RocketStageBar';
import {
  ROCKET_EQUIPMENTS,
  ROCKET_QUIZZES,
  ROCKET_STAGE_STEPS,
} from './rocketData';
import './rocket.css';

export { RocketEquipIcon, type RocketEquipIconProps } from './RocketEquipIcon';
export {
  ROCKET_EQUIPMENTS,
  ROCKET_STAGE_STEPS,
  ROCKET_QUIZZES,
} from './rocketData';

export const ROCKET_COMPLETION_SPEECH_SOURCE = 'rocket-completion';

export interface RocketExplorerProps {
  passportTarget?: ExplorationTarget | null;
  onBackHome?: () => void;
  onSwitchToSolar?: () => void;
  guideRef?: React.Ref<GuidedExplorerHandle>;
  onGuideStepChange?: (info: GuideStepInfo) => void;
}

const EQUIPMENT_TOUR_ORDER: string[] = [
  'launch-rocket',
  'spacesuit',
  'space-station',
  'satellite',
  'lunar-rover',
  'mars-rover',
  'space-telescope',
  'return-capsule',
];

const EQUIPMENT_ACTIVITIES = [
  'speak-story',
  'speak-follow',
  'experiment',
] as const;
type EquipmentActivity = (typeof EQUIPMENT_ACTIVITIES)[number];
type EquipmentActivitiesMap = Partial<Record<EquipmentActivity, true>>;

const STAGE_GUIDE_HINTS: Record<RocketStageStep['id'], string> = {
  liftoff: '点击「1. 发射塔点火」看运载火箭准备喷火冲天',
  orbit: '点击「2. 地球太空站」飞进轨道看看宇航员的天空城堡',
  landing: '点击「3. 外星大探险」去月球和火星找玉兔和祝融',
  return: '点击「4. 降落伞回家」看返回舱打开红白大降落伞降落',
};

const EXPERIMENT_SFX_MAP: Record<string, SoundEffectType> = {
  'launch-rocket': 'countdown',
  'space-station': 'docking',
  satellite: 'docking',
  'space-telescope': 'docking',
  'return-capsule': 'parachute',
  spacesuit: 'sparkle',
  'lunar-rover': 'sparkle',
  'mars-rover': 'sparkle',
};

function getTourIndexForEquipment(equipmentId: string): number {
  const idx = EQUIPMENT_TOUR_ORDER.indexOf(equipmentId);
  return idx >= 0 ? idx : 0;
}

export function RocketExplorer({
  passportTarget,
  onBackHome,
  onSwitchToSolar,
  guideRef,
  onGuideStepChange,
}: RocketExplorerProps): React.JSX.Element {
  const progress = useExplorerProgress();

  const [activeStageId, setActiveStageId] =
    useState<RocketStageStep['id']>('liftoff');
  const [stageSelectionCount, setStageSelectionCount] = useState<number>(0);
  const [selectedEquipmentId, setSelectedEquipmentId] =
    useState<string>('launch-rocket');
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const [activeExperiment, setActiveExperiment] = useState<
    RocketEquipment['experiment'] | null
  >(null);
  const [experimentTriggerTick, setExperimentTriggerTick] = useState<number>(0);

  const [panelMode, setPanelMode] = useState<'explore' | 'quiz'>('explore');
  const [currentQuizIndex, setCurrentQuizIndex] = useState<number>(0);
  const [quizStatus, setQuizStatus] = useState<'idle' | 'correct' | 'wrong'>(
    'idle'
  );
  const [quizMessage, setQuizMessage] = useState<string>('');
  const [quizSelectedOptionId, setQuizSelectedOptionId] = useState<
    string | null
  >(null);
  const [quizFeedback, setQuizFeedback] = useState<{
    targetId: string;
    correct: boolean;
    nonce: number;
  } | null>(null);

  const [guidePhase, setGuidePhase] = useState<'stages' | 'equipments'>(
    'stages'
  );
  const [stageGuideIndex, setStageGuideIndex] = useState<number>(0);
  const [equipActivities, setEquipActivities] = useState<
    Record<string, EquipmentActivitiesMap>
  >({});

  const experimentTimerRef = useRef<number | null>(null);
  const launchRocketSfxTimerRef = useRef<number | null>(null);
  const quizCelebrateTimerRef = useRef<number | null>(null);
  const lastReportedGuideRef = useRef<string>('');
  const onGuideStepChangeRef = useRef(onGuideStepChange);
  onGuideStepChangeRef.current = onGuideStepChange;

  const activeStageStep = useMemo(() => {
    return (
      ROCKET_STAGE_STEPS.find((step) => step.id === activeStageId) ??
      ROCKET_STAGE_STEPS[0]
    );
  }, [activeStageId]);

  const selectedEquipment = useMemo(() => {
    return (
      ROCKET_EQUIPMENTS.find((item) => item.id === selectedEquipmentId) ??
      ROCKET_EQUIPMENTS[0]
    );
  }, [selectedEquipmentId]);

  const tourIndex = getTourIndexForEquipment(selectedEquipmentId);
  const pendingActivity = EQUIPMENT_ACTIVITIES.find(
    (activity) => !equipActivities[selectedEquipmentId]?.[activity]
  );
  const nextEquipmentId = EQUIPMENT_TOUR_ORDER.slice(tourIndex + 1)
    .concat(EQUIPMENT_TOUR_ORDER.slice(0, tourIndex))
    .find((id) =>
      EQUIPMENT_ACTIVITIES.some((activity) => !equipActivities[id]?.[activity])
    );
  const nextEquipment = ROCKET_EQUIPMENTS.find(
    (item) => item.id === nextEquipmentId
  );

  const recordActivity = useCallback(
    (id: string, activity: EquipmentActivity) => {
      setEquipActivities((prev) =>
        prev[id]?.[activity]
          ? prev
          : {
              ...prev,
              [id]: { ...prev[id], [activity]: true },
            }
      );
    },
    []
  );

  const unlockedBadgeIds = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const item of ROCKET_EQUIPMENTS) {
      if (progress.badges[item.id]) {
        map[item.id] = true;
      }
    }
    return map;
  }, [progress.badges]);

  const unlockEquipmentBadge = useCallback((equipment: RocketEquipment) => {
    progressService.unlockBadge({
      id: equipment.id,
      project: 'rocket',
      zh: equipment.term.zh,
      pinyin: equipment.term.pinyin,
      en: equipment.term.en,
      color: equipment.primaryColor,
    });
  }, []);

  // 选中装备变化时自动点亮对应徽章
  useEffect(() => {
    unlockEquipmentBadge(selectedEquipment);
  }, [selectedEquipment, unlockEquipmentBadge]);

  // 组件卸载时彻底停止语音并清理全部定时器
  useEffect(() => {
    return () => {
      if (experimentTimerRef.current !== null) {
        window.clearTimeout(experimentTimerRef.current);
      }
      if (launchRocketSfxTimerRef.current !== null) {
        window.clearTimeout(launchRocketSfxTimerRef.current);
      }
      if (quizCelebrateTimerRef.current !== null) {
        window.clearTimeout(quizCelebrateTimerRef.current);
      }
      audioService.stopSpeech();
    };
  }, []);

  const clearExperimentTimers = useCallback(() => {
    if (experimentTimerRef.current !== null) {
      window.clearTimeout(experimentTimerRef.current);
      experimentTimerRef.current = null;
    }
    if (launchRocketSfxTimerRef.current !== null) {
      window.clearTimeout(launchRocketSfxTimerRef.current);
      launchRocketSfxTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const target = ROCKET_EQUIPMENTS.find((item) => item.id === passportTarget?.id);
    if (!target) return;
    const stage = ROCKET_STAGE_STEPS.find((step) => step.cameraZone === target.zone);
    if (stage) {
      setActiveStageId(stage.id);
      setStageSelectionCount((count) => count + 1);
    }
    clearExperimentTimers();
    setActiveExperiment(null);
    setPanelMode('explore');
    setSelectedEquipmentId(target.id);
    setGuidePhase('equipments');
    unlockEquipmentBadge(target);
  }, [passportTarget, clearExperimentTimers, unlockEquipmentBadge]);

  const handleSelectEquipment = useCallback(
    (equipmentId: string) => {
      const target = ROCKET_EQUIPMENTS.find((item) => item.id === equipmentId);
      if (!target) return;
      setSelectedEquipmentId(target.id);
      unlockEquipmentBadge(target);
      setGuidePhase('equipments');
      audioService.playSfx('select');
    },
    [unlockEquipmentBadge]
  );

  const handleRunExperiment = useCallback(
    (equipment: RocketEquipment) => {
      clearExperimentTimers();
      setActiveExperiment({ ...equipment.experiment });
      setExperimentTriggerTick((tick) => tick + 1);

      const sfx = EXPERIMENT_SFX_MAP[equipment.id] ?? 'sparkle';
      audioService.playSfx(sfx);
      if (equipment.id === 'launch-rocket') {
        launchRocketSfxTimerRef.current = window.setTimeout(() => {
          audioService.playSfx('rocket');
          launchRocketSfxTimerRef.current = null;
        }, 680);
      }
      audioService.speakZh(equipment.experiment.activeHint);

      setGuidePhase('equipments');
      recordActivity(equipment.id, 'experiment');

      experimentTimerRef.current = window.setTimeout(() => {
        setActiveExperiment(null);
        experimentTimerRef.current = null;
      }, 6200);
    },
    [clearExperimentTimers, recordActivity]
  );

  const handleIgniteLaunch = useCallback(() => {
    const rocketEquip = ROCKET_EQUIPMENTS[0];
    if (!rocketEquip) return;
    if (panelMode === 'explore') {
      setSelectedEquipmentId(rocketEquip.id);
      unlockEquipmentBadge(rocketEquip);
    }
    setActiveStageId('liftoff');
    handleRunExperiment(rocketEquip);
  }, [handleRunExperiment, panelMode, unlockEquipmentBadge]);

  const handleSubmitQuizAnswer = useCallback(
    (optionId: string) => {
      const currentQuiz = ROCKET_QUIZZES[currentQuizIndex] ?? ROCKET_QUIZZES[0];
      if (!currentQuiz || quizStatus === 'correct') {
        return;
      }
      setQuizSelectedOptionId(optionId);
      const pickedEquip = ROCKET_EQUIPMENTS.find((item) => item.id === optionId);
      const targetEquip = ROCKET_EQUIPMENTS.find(
        (item) => item.id === currentQuiz.targetId
      );

      if (optionId === currentQuiz.targetId) {
        setQuizStatus('correct');
        setQuizMessage(currentQuiz.successSpeechZh);
        setQuizFeedback((prev) => ({
          targetId: optionId,
          correct: true,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
        progressService.markQuizCompleted(currentQuiz.id);
        if (targetEquip) {
          setSelectedEquipmentId(targetEquip.id);
          unlockEquipmentBadge(targetEquip);
        }
        audioService.playSfx('quizRight');
        if (quizCelebrateTimerRef.current !== null) {
          window.clearTimeout(quizCelebrateTimerRef.current);
        }
        quizCelebrateTimerRef.current = window.setTimeout(() => {
          audioService.playSfx('celebrate');
          quizCelebrateTimerRef.current = null;
        }, 180);
        audioService.speakZh(currentQuiz.successSpeechZh);
      } else {
        setQuizStatus('wrong');
        const hintMsg = `你点的是${pickedEquip?.term.zh ?? '这个装备'}哦，再找一找提示：${
          targetEquip?.shortTitle ?? '换一个装备试试'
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
    [currentQuizIndex, quizStatus, unlockEquipmentBadge]
  );

  const handleCanvasEquipmentClick = useCallback(
    (equipmentId: string) => {
      if (panelMode === 'quiz' && quizStatus !== 'correct') {
        handleSubmitQuizAnswer(equipmentId);
        return;
      }
      handleSelectEquipment(equipmentId);
    },
    [handleSelectEquipment, handleSubmitQuizAnswer, panelMode, quizStatus]
  );

  const handleSelectStageStep = useCallback(
    (step: RocketStageStep) => {
      clearExperimentTimers();
      setActiveExperiment(null);
      setActiveStageId(step.id);
      setStageSelectionCount((count) => count + 1);
      const focusEquip = ROCKET_EQUIPMENTS.find(
        (item) => item.id === step.focusTargetId
      );
      if (focusEquip) {
        setSelectedEquipmentId(focusEquip.id);
        unlockEquipmentBadge(focusEquip);
      }
      audioService.playSfx(step.id === 'liftoff' ? 'rocket' : 'select');
      audioService.speakZh(step.analogyZh);

      const idx = ROCKET_STAGE_STEPS.findIndex((s) => s.id === step.id);
      if (idx >= 0 && idx < ROCKET_STAGE_STEPS.length - 1) {
        setGuidePhase('stages');
        setStageGuideIndex(idx + 1);
      } else {
        setGuidePhase('equipments');
      }
    },
    [clearExperimentTimers, unlockEquipmentBadge]
  );

  const handleSpeakAnalogy = useCallback((step: RocketStageStep) => {
    audioService.playSfx('tap');
    audioService.speakZh(step.analogyZh);
  }, []);

  const handleTogglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
    audioService.playSfx('tap');
  }, []);

  const handleBilingualAction = useCallback(
    (action: 'speak-story' | 'speak-en' | 'speak-follow') => {
      setGuidePhase('equipments');
      if (action !== 'speak-en') {
        recordActivity(selectedEquipmentId, action);
      }
    },
    [recordActivity, selectedEquipmentId]
  );

  const handleChangePanelMode = useCallback(
    (mode: 'explore' | 'quiz') => {
      setPanelMode(mode);
      audioService.playSfx('tap');
      if (mode === 'quiz') {
        clearExperimentTimers();
        setActiveExperiment(null);
        const quiz = ROCKET_QUIZZES[currentQuizIndex] ?? ROCKET_QUIZZES[0];
        if (quiz) {
          audioService.speakZh(quiz.questionZh);
        }
      }
    },
    [clearExperimentTimers, currentQuizIndex]
  );

  const handleSpeakQuiz = useCallback((quiz: SpaceQuizItem) => {
    audioService.playSfx('tap');
    audioService.speakZh(quiz.questionZh);
  }, []);

  const handleNextQuiz = useCallback(() => {
    const nextIdx = Math.min(ROCKET_QUIZZES.length - 1, currentQuizIndex + 1);
    setCurrentQuizIndex(nextIdx);
    setQuizStatus('idle');
    setQuizMessage('');
    setQuizSelectedOptionId(null);
    audioService.playSfx('tap');
    const nextQuiz = ROCKET_QUIZZES[nextIdx];
    if (nextQuiz) {
      audioService.speakZh(nextQuiz.questionZh);
    }
  }, [currentQuizIndex]);

  const handleRestartQuizzes = useCallback(() => {
    setCurrentQuizIndex(0);
    setQuizStatus('idle');
    setQuizMessage('');
    setQuizSelectedOptionId(null);
    audioService.playSfx('tap');
    const firstQuiz = ROCKET_QUIZZES[0];
    if (firstQuiz) {
      audioService.speakZh(firstQuiz.questionZh);
    }
  }, []);

  // 计算当前引导状态与高亮目标元素
  const currentGuide = useMemo<{
    info: GuideStepInfo;
    stageGuideId: RocketStageStep['id'] | null;
    panelGuideTarget: RocketPanelGuideTarget;
  }>(() => {
    if (panelMode === 'quiz') {
      const currentQuiz = ROCKET_QUIZZES[currentQuizIndex] ?? ROCKET_QUIZZES[0];
      const progressText = `航天寻宝 · 第 ${currentQuizIndex + 1}/${ROCKET_QUIZZES.length} 题`;
      if (quizStatus === 'correct') {
        const isLastQuiz = currentQuizIndex >= ROCKET_QUIZZES.length - 1;
        if (isLastQuiz) {
          return {
            info: {
              progressText,
              stepLabelZh: '寻宝全通关啦！点击「再玩一轮」重新挑战',
              activeTargetId: 'rocket-quiz-restart',
            },
            stageGuideId: null,
            panelGuideTarget: { kind: 'quiz-restart' },
          };
        }
        return {
          info: {
            progressText,
            stepLabelZh: '答对啦！点击「太棒了！下一题」继续寻宝',
            activeTargetId: 'rocket-quiz-next',
          },
          stageGuideId: null,
          panelGuideTarget: { kind: 'quiz-next' },
        };
      }
      return {
        info: {
          progressText,
          stepLabelZh: `先听题目「${currentQuiz.questionZh.slice(0, 12)}…」，再找出装备`,
          activeTargetId: `rocket-quiz-speak-${currentQuiz.id}`,
          awaitingAnswer: true,
        },
        stageGuideId: null,
        panelGuideTarget: { kind: 'quiz-speak' },
      };
    }

    if (guidePhase === 'stages') {
      const step = ROCKET_STAGE_STEPS[stageGuideIndex] ?? ROCKET_STAGE_STEPS[0];
      return {
        info: {
          progressText: `火箭探索 · 任务步骤 (${stageGuideIndex + 1}/${ROCKET_STAGE_STEPS.length})`,
          stepLabelZh: STAGE_GUIDE_HINTS[step.id],
          activeTargetId: `rocket-stage-${step.id}`,
        },
        stageGuideId: step.id,
        panelGuideTarget: null,
      };
    }

    const equip = selectedEquipment;
    const progressText = `火箭探索 · ${equip.term.zh} (${tourIndex + 1}/${EQUIPMENT_TOUR_ORDER.length})`;

    if (pendingActivity === 'speak-story') {
      return {
        info: {
          progressText,
          stepLabelZh: `听「${equip.term.zh}」讲中文故事`,
          activeTargetId: `rocket-${equip.id}-speak-story`,
        },
        stageGuideId: null,
        panelGuideTarget: { kind: 'bilingual', action: 'speak-story' },
      };
    }
    if (pendingActivity === 'speak-follow') {
      return {
        info: {
          progressText,
          stepLabelZh: `跟我慢速念英文 ${equip.term.en}`,
          activeTargetId: `rocket-${equip.id}-speak-follow`,
        },
        stageGuideId: null,
        panelGuideTarget: { kind: 'bilingual', action: 'speak-follow' },
      };
    }
    if (pendingActivity === 'experiment') {
      return {
        info: {
          progressText,
          stepLabelZh: `动手做实验：${equip.experiment.buttonLabel}`,
          activeTargetId: `rocket-${equip.id}-experiment`,
        },
        stageGuideId: null,
        panelGuideTarget: { kind: 'experiment' },
      };
    }

    if (!nextEquipment) {
      return {
        info: {
          progressText,
          stepLabelZh: '八大航天装备探索完成！按空格继续太空下一站',
          activeTargetId: 'rocket-finish-tour',
        },
        stageGuideId: null,
        panelGuideTarget: null,
      };
    }

    return {
      info: {
        progressText,
        stepLabelZh: `前往认识下一件装备：${nextEquipment.term.zh}`,
        activeTargetId: `rocket-chip-${nextEquipment.id}`,
      },
      stageGuideId: null,
      panelGuideTarget: { kind: 'equip-chip', equipmentId: nextEquipment.id },
    };
  }, [
    currentQuizIndex,
    guidePhase,
    nextEquipment,
    panelMode,
    pendingActivity,
    quizStatus,
    selectedEquipment,
    stageGuideIndex,
    tourIndex,
  ]);

  // 同步引导信息给外层控制台
  useEffect(() => {
    const serialized = JSON.stringify(currentGuide.info);
    if (lastReportedGuideRef.current !== serialized) {
      lastReportedGuideRef.current = serialized;
      onGuideStepChangeRef.current?.(currentGuide.info);
    }
  }, [currentGuide.info]);

  // 暴露给 Space 空格键与自动连读的步进控制器
  const triggerGuidedStep = useCallback((): 'advanced' | 'finished' => {
    if (panelMode === 'quiz') {
      const currentQuiz = ROCKET_QUIZZES[currentQuizIndex] ?? ROCKET_QUIZZES[0];
      if (quizStatus === 'correct') {
        if (currentQuizIndex >= ROCKET_QUIZZES.length - 1) {
          handleRestartQuizzes();
        } else {
          handleNextQuiz();
        }
      } else if (currentQuiz) {
        handleSpeakQuiz(currentQuiz);
      }
      return 'advanced';
    }

    if (guidePhase === 'stages') {
      const step = ROCKET_STAGE_STEPS[stageGuideIndex] ?? ROCKET_STAGE_STEPS[0];
      handleSelectStageStep(step);
      return 'advanced';
    }

    const equip = selectedEquipment;

    if (pendingActivity === 'speak-story') {
      audioService.playSfx('tap');
      audioService.speakZh(
        `${equip.term.zh}，${equip.shortTitle}。${equip.storyZh} 记忆口诀：${equip.term.memoryTip}`
      );
      recordActivity(equip.id, 'speak-story');
      return 'advanced';
    }

    if (pendingActivity === 'speak-follow') {
      progressService.recordEnglishRead({
        id: equip.id,
        project: 'rocket',
        zh: equip.term.zh,
        pinyin: equip.term.pinyin,
        en: equip.term.en,
        color: equip.primaryColor,
      });
      audioService.playSfx('sparkle');
      audioService.speakFollowAlong(equip.term.zh, equip.term.en);
      recordActivity(equip.id, 'speak-follow');
      return 'advanced';
    }

    if (pendingActivity === 'experiment') {
      handleRunExperiment(equip);
      return 'advanced';
    }

    if (nextEquipment) {
      setSelectedEquipmentId(nextEquipment.id);
      unlockEquipmentBadge(nextEquipment);
      audioService.playSfx('select');
      audioService.speakZh(
        `下一站，一起来认识${nextEquipment.term.zh}，${nextEquipment.term.en}！`
      );
      return 'advanced';
    }

    audioService.playSfx('celebrate');
    audioService.speakZh(
      '太棒啦！小宇航员已经认识全部八大航天装备，准备去探索太阳系吧！',
      ROCKET_COMPLETION_SPEECH_SOURCE
    );
    return 'finished';
  }, [
    currentQuizIndex,
    guidePhase,
    handleNextQuiz,
    handleRestartQuizzes,
    handleRunExperiment,
    handleSelectStageStep,
    handleSpeakQuiz,
    nextEquipment,
    panelMode,
    pendingActivity,
    quizStatus,
    recordActivity,
    selectedEquipment,
    stageGuideIndex,
    unlockEquipmentBadge,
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
    <section className="rocket-explorer" aria-labelledby="rocket-view-heading">
      <header className="rocket-subbar">
        <div className="rocket-title-block">
          <h1 id="rocket-view-heading" tabIndex={-1} className="rocket-hero-title">
            火箭与航天探索
          </h1>
          <p className="rocket-hero-subtitle">
            从发射塔点火到降落伞回家，收集 {unlockedCount}/{ROCKET_EQUIPMENTS.length} 枚航天装备徽章
          </p>
        </div>

        {(onSwitchToSolar || onBackHome) && (
          <div className="rocket-quick-links">
            {onSwitchToSolar && (
              <button
                type="button"
                className="rocket-link-btn"
                onClick={onSwitchToSolar}
              >
                ☀️ 去太阳系看看
              </button>
            )}
            {onBackHome && (
              <button
                type="button"
                className="rocket-link-btn"
                onClick={onBackHome}
              >
                🏠 回探索基地
              </button>
            )}
          </div>
        )}
      </header>

      <div className="rocket-workspace">
        <div className="rocket-stage-column">
          <RocketCanvas
            equipments={ROCKET_EQUIPMENTS}
            selectedEquipmentId={selectedEquipmentId}
            activeStageStep={activeStageStep}
            stageSelectionCount={stageSelectionCount}
            isPaused={isPaused}
            onTogglePause={handleTogglePause}
            activeExperiment={activeExperiment}
            experimentTriggerTick={experimentTriggerTick}
            onSelectEquipment={handleCanvasEquipmentClick}
            onIgniteLaunch={handleIgniteLaunch}
            quizFeedback={quizFeedback}
            isQuizMode={panelMode === 'quiz'}
          />

          <RocketStageBar
            steps={ROCKET_STAGE_STEPS}
            activeStepId={activeStageStep.id}
            activeGuideStageId={currentGuide.stageGuideId}
            onSelectStep={handleSelectStageStep}
            onSpeakAnalogy={handleSpeakAnalogy}
          />
        </div>

        <RocketLabPanel
          equipments={ROCKET_EQUIPMENTS}
          selectedEquipment={selectedEquipment}
          unlockedBadgeIds={unlockedBadgeIds}
          activeExperimentId={activeExperiment?.id ?? null}
          guideTarget={currentGuide.panelGuideTarget}
          onBilingualAction={handleBilingualAction}
          onSelectEquipment={handleSelectEquipment}
          onRunExperiment={handleRunExperiment}
          quizzes={ROCKET_QUIZZES}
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
    </section>
  );
}
