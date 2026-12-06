import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audioService, type SoundEffectType } from '../../services/audioService';
import {
  progressService,
  useExplorerProgress,
} from '../../services/progressService';
import type {
  GalaxyLandmark,
  ScaleStep,
  SpaceQuizItem,
} from '../../types/space';
import { GalaxyCanvas } from './GalaxyCanvas';
import { GalaxyPanel } from './GalaxyPanel';
import { GalaxyScaleBar } from './GalaxyScaleBar';
import {
  GALAXY_LANDMARKS,
  GALAXY_QUIZZES,
  GALAXY_SCALE_STEPS,
} from './galaxyData';
import './galaxy.css';

export interface GalaxyExplorerProps {
  onBackHome?: () => void;
  onSwitchToSolar?: () => void;
}

export {
  GALAXY_LANDMARKS,
  GALAXY_SCALE_STEPS,
  GALAXY_QUIZZES,
} from './galaxyData';

const EXPERIMENT_SFX_MAP: Record<string, SoundEffectType> = {
  'black-hole': 'blackhole',
  pulsar: 'pulsar',
  nebula: 'nebula',
  supernova: 'celebrate',
};

export function GalaxyExplorer({
  onBackHome,
  onSwitchToSolar,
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
  const [quizSelectedOptionId, setQuizSelectedOptionId] = useState<
    string | null
  >(null);

  const experimentTimerRef = useRef<number | null>(null);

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
    };
  }, [unlockLandmarkBadge]);

  const handleSelectLandmark = useCallback(
    (landmarkId: string) => {
      const landmark = GALAXY_LANDMARKS.find((item) => item.id === landmarkId);
      if (!landmark) {
        return;
      }
      setSelectedLandmarkId(landmarkId);
      unlockLandmarkBadge(landmark);
      audioService.playSfx('select');
    },
    [unlockLandmarkBadge]
  );

  const handleSubmitQuizAnswer = useCallback(
    (optionId: string) => {
      const currentQuiz = GALAXY_QUIZZES[currentQuizIndex] ?? GALAXY_QUIZZES[0];
      if (!currentQuiz || quizStatus === 'correct') {
        return;
      }
      setQuizSelectedOptionId(optionId);
      if (optionId === currentQuiz.targetId) {
        setQuizStatus('correct');
        progressService.markQuizCompleted(currentQuiz.id);
        const targetLandmark = GALAXY_LANDMARKS.find(
          (item) => item.id === optionId
        );
        if (targetLandmark) {
          setSelectedLandmarkId(targetLandmark.id);
          unlockLandmarkBadge(targetLandmark);
        }
        const isFinal = currentQuizIndex >= GALAXY_QUIZZES.length - 1;
        audioService.playSfx(isFinal ? 'celebrate' : 'quizRight');
        audioService.speakZh(currentQuiz.successSpeechZh);
      } else {
        setQuizStatus('wrong');
        audioService.playSfx('quizTryAgain');
        audioService.speakZh('差一点点就答对啦，再去星图上找一找吧！');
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
      handleSelectLandmark(landmarkId);
    },
    [handleSelectLandmark, handleSubmitQuizAnswer, panelMode, quizStatus]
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

  const handleRunExperiment = useCallback((landmark: GalaxyLandmark) => {
    if (experimentTimerRef.current !== null) {
      window.clearTimeout(experimentTimerRef.current);
    }
    setActiveExperimentId(landmark.experiment.id);
    setExperimentTriggerTick((prev) => prev + 1);
    const sfx = EXPERIMENT_SFX_MAP[landmark.id] ?? 'sparkle';
    audioService.playSfx(sfx);
    audioService.speakZh(landmark.experiment.activeHint);

    experimentTimerRef.current = window.setTimeout(() => {
      setActiveExperimentId(null);
      experimentTimerRef.current = null;
    }, 6500);
  }, []);

  const handlePlayPulseTick = useCallback(() => {
    audioService.playSfx('pulsar');
  }, []);

  const handleChangePanelMode = useCallback((mode: 'explore' | 'quiz') => {
    setPanelMode(mode);
    audioService.playSfx('tap');
    if (mode === 'quiz') {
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
    const nextIdx = Math.min(GALAXY_QUIZZES.length - 1, currentQuizIndex + 1);
    setCurrentQuizIndex(nextIdx);
    setQuizStatus('idle');
    setQuizSelectedOptionId(null);
    audioService.playSfx('tap');
    const nextQuiz = GALAXY_QUIZZES[nextIdx];
    if (nextQuiz) {
      audioService.speakZh(nextQuiz.questionZh);
    }
  }, [currentQuizIndex]);

  const handleRestartQuizzes = useCallback(() => {
    setCurrentQuizIndex(0);
    setQuizStatus('idle');
    setQuizSelectedOptionId(null);
    audioService.playSfx('tap');
    const firstQuiz = GALAXY_QUIZZES[0];
    if (firstQuiz) {
      audioService.speakZh(firstQuiz.questionZh);
    }
  }, []);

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
          />

          <GalaxyScaleBar
            steps={GALAXY_SCALE_STEPS}
            activeStepId={activeScaleStep.id}
            onSelectStep={handleSelectScaleStep}
            onSpeakAnalogy={handleSpeakAnalogy}
          />
        </div>

        <GalaxyPanel
          landmarks={GALAXY_LANDMARKS}
          selectedLandmark={selectedLandmark}
          unlockedBadgeIds={unlockedBadgeIds}
          activeExperimentId={activeExperimentId}
          onSelectLandmark={handleSelectLandmark}
          onRunExperiment={handleRunExperiment}
          quizzes={GALAXY_QUIZZES}
          panelMode={panelMode}
          onChangePanelMode={handleChangePanelMode}
          currentQuizIndex={currentQuizIndex}
          quizStatus={quizStatus}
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
