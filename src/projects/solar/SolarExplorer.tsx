import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useImperativeHandle,
} from 'react';
import { ExplorerHeader } from '../../components/ExplorerHeader';
import { getQuizGuide } from '../../utils/quiz';
import type { ExplorationTarget, GuideStepInfo, GuidedExplorerHandle, SolarBody } from '../../types/space';
import { SOLAR_BODIES, SOLAR_QUIZZES } from './solarData';
import { SolarCanvas } from './SolarCanvas';
import {
  SolarLabPanel,
  PlanetThumbIcon,
  type SolarPanelTab,
  type SolarGuidePanelTarget,
} from './SolarLabPanel';
import { audioService } from '../../services/audioService';
import { progressService, useExplorerProgress } from '../../services/progressService';
import './solar.css';

export { SOLAR_BODIES, SOLAR_QUIZZES } from './solarData';
export { PlanetThumbIcon, type PlanetThumbIconProps } from './SolarLabPanel';

export interface SolarExplorerProps {
  passportTarget?: ExplorationTarget | null;
  onBackHome?: () => void;
  onSwitchToGalaxy?: () => void;
  guideRef?: React.Ref<GuidedExplorerHandle>;
  onGuideStepChange?: (info: GuideStepInfo) => void;
}

type ExploreSubStep = 0 | 1 | 2 | 3 | 4;

export function SolarExplorer({
  passportTarget,
  onBackHome,
  onSwitchToGalaxy,
  guideRef,
  onGuideStepChange,
}: SolarExplorerProps): React.JSX.Element {
  const [selectedId, setSelectedId] = useState<string>('earth');
  const [focusNonce, setFocusNonce] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<SolarPanelTab>('explore');
  const [subStep, setSubStep] = useState<ExploreSubStep>(0);
  const [touredIds, setTouredIds] = useState<string[]>(['earth']);

  const [activeExperiment, setActiveExperiment] = useState<SolarBody['experiment'] | null>(null);
  const [isJumping, setIsJumping] = useState<boolean>(false);

  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [quizStatus, setQuizStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [quizMessage, setQuizMessage] = useState<string>('');
  const [quizFeedback, setQuizFeedback] = useState<{
    targetId: string;
    correct: boolean;
    nonce: number;
  } | null>(null);

  const celebrateTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const jumpTimerRef = useRef<number | null>(null);
  const onGuideStepChangeRef = useRef(onGuideStepChange);
  onGuideStepChangeRef.current = onGuideStepChange;

  const progress = useExplorerProgress();

  const bodyIndex = Math.max(
    0,
    SOLAR_BODIES.findIndex((b) => b.id === selectedId)
  );
  const selectedBody = SOLAR_BODIES[bodyIndex] ?? SOLAR_BODIES[3];
  const nextBody = SOLAR_BODIES.slice(bodyIndex + 1)
    .concat(SOLAR_BODIES.slice(0, bodyIndex))
    .find((body) => !touredIds.includes(body.id)) ?? selectedBody;
  const isTourFinished = touredIds.length >= SOLAR_BODIES.length;
  const currentQuiz = SOLAR_QUIZZES[quizIndex] ?? SOLAR_QUIZZES[0];

  const unlockedSolarCount = SOLAR_BODIES.filter(
    (b) => Boolean(progress.badges[`solar:${b.id}`] ?? progress.badges[b.id])
  ).length;

  // 选中任意天体时自动收集对应的太阳系徽章
  useEffect(() => {
    progressService.unlockBadge({
      id: selectedBody.id,
      project: 'solar',
      zh: selectedBody.term.zh,
      pinyin: selectedBody.term.pinyin,
      en: selectedBody.term.en,
      color: selectedBody.primaryColor,
    });
  }, [selectedBody]);

  // 卸载时清理全部定时器和语音
  useEffect(() => {
    return () => {
      if (celebrateTimerRef.current !== null) window.clearTimeout(celebrateTimerRef.current);
      if (hintTimerRef.current !== null) {
        window.clearTimeout(hintTimerRef.current);
      }
      if (jumpTimerRef.current !== null) {
        window.clearTimeout(jumpTimerRef.current);
      }
      audioService.stopSpeech();
    };
  }, []);

  const clearExperiment = useCallback(() => {
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
    setActiveExperiment(null);
  }, []);

  const handleAnswerQuiz = useCallback(
    (optionId: string) => {
      if (quizStatus === 'correct') return;
      const targetBody = SOLAR_BODIES.find((b) => b.id === currentQuiz.targetId);
      const pickedBody = SOLAR_BODIES.find((b) => b.id === optionId);

      if (optionId === currentQuiz.targetId) {
        setSelectedId(optionId);
        setTouredIds((prev) => prev.includes(optionId) ? prev : [...prev, optionId]);
        setSubStep(0);
        setFocusNonce((n) => n + 1);
        setQuizStatus('correct');
        setQuizMessage(currentQuiz.successSpeechZh);
        setQuizFeedback((prev) => ({
          targetId: optionId,
          correct: true,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
        progressService.markQuizCompleted(currentQuiz.id);
        audioService.playSfx('quizRight');
        celebrateTimerRef.current = window.setTimeout(() => {
          celebrateTimerRef.current = null;
          audioService.playSfx('celebrate');
        }, 180);
        audioService.speakZh(currentQuiz.successSpeechZh);
      } else {
        setQuizStatus('wrong');
        const hintMsg = `你点的是${pickedBody?.term.zh ?? '这颗星'}哦，再找一找提示：${
          targetBody?.shortTitle ?? '换一颗试试'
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
    [currentQuiz, quizStatus]
  );

  const selectBody = useCallback(
    (id: string) => {
      if (jumpTimerRef.current !== null) {
        window.clearTimeout(jumpTimerRef.current);
        jumpTimerRef.current = null;
      }
      setIsJumping(false);
      setSelectedId(id);
      setFocusNonce((n) => n + 1);
      clearExperiment();
      setSubStep(0);
      setTouredIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    },
    [clearExperiment]
  );

  useEffect(() => {
    if (!passportTarget || !SOLAR_BODIES.some((body) => body.id === passportTarget.id)) return;
    setActiveTab('explore');
    selectBody(passportTarget.id);
  }, [passportTarget, selectBody]);

  const handleSelectBody = useCallback((id: string) => {
    if (activeTab === 'quiz') {
      handleAnswerQuiz(id);
      return;
    }
    audioService.stopSpeech();
    selectBody(id);
    audioService.playSfx('select');
  }, [activeTab, handleAnswerQuiz, selectBody]);

  const handleTriggerExperiment = useCallback(() => {
    clearExperiment();
    setActiveExperiment({ ...selectedBody.experiment });
    hintTimerRef.current = window.setTimeout(() => {
      clearExperiment();
    }, 5500);

    const sfx =
      selectedBody.id === 'sun' || selectedBody.id === 'comet'
        ? 'rocket'
        : 'sparkle';
    audioService.playSfx(sfx);
    audioService.speakZh(selectedBody.experiment.activeHint);
    setSubStep((prev) => (prev <= 2 ? 3 : prev));
  }, [clearExperiment, selectedBody]);

  const handleTriggerJump = useCallback(() => {
    if (jumpTimerRef.current !== null) {
      window.clearTimeout(jumpTimerRef.current);
    }
    setIsJumping(false);
    window.requestAnimationFrame(() => {
      setIsJumping(true);
    });
    audioService.playSfx(selectedBody.jumpMultiplier >= 2 ? 'rocket' : 'sparkle');
    audioService.speakZh(selectedBody.jumpNote);
    jumpTimerRef.current = window.setTimeout(() => {
      setIsJumping(false);
      jumpTimerRef.current = null;
    }, 950);
    setSubStep((prev) => (prev <= 3 ? 4 : prev));
  }, [selectedBody]);

  const handleBilingualAction = useCallback(
    (action: 'speak-story' | 'speak-en' | 'speak-follow') => {
      if (action === 'speak-story') {
        setSubStep((prev) => (prev === 0 ? 1 : prev));
      } else if (action === 'speak-follow') {
        setSubStep((prev) => (prev <= 1 ? 2 : prev));
      } else if (action === 'speak-en') {
        setSubStep((prev) => (prev === 0 ? 1 : prev));
      }
    },
    []
  );

  const handleChangeTab = useCallback(
    (tab: SolarPanelTab) => {
      audioService.stopSpeech();
      if (celebrateTimerRef.current !== null) {
        window.clearTimeout(celebrateTimerRef.current);
        celebrateTimerRef.current = null;
      }
      setActiveTab(tab);
      if (tab === 'quiz') {
        clearExperiment();
        audioService.playSfx('tap');
        audioService.speakZh(currentQuiz.questionZh);
      }
    },
    [clearExperiment, currentQuiz]
  );

  const handleNextQuiz = useCallback(() => {
    const nextIdx = (quizIndex + 1) % SOLAR_QUIZZES.length;
    setQuizIndex(nextIdx);
    setQuizStatus('idle');
    setQuizFeedback(null);
    setQuizMessage('');
    audioService.playSfx('tap');
    audioService.speakZh(SOLAR_QUIZZES[nextIdx].questionZh);
  }, [quizIndex]);

  const handleRestartQuiz = useCallback(() => {
    setQuizIndex(0);
    setQuizStatus('idle');
    setQuizFeedback(null);
    setQuizMessage('');
    audioService.playSfx('tap');
    audioService.speakZh(SOLAR_QUIZZES[0].questionZh);
  }, []);

  // 计算当前步骤高亮与引导状态
  let panelGuideTarget: SolarGuidePanelTarget = null;
  let dockGuideId: string | null = null;
  let finishGalaxyGuide = false;
  let guideInfo: GuideStepInfo;

  if (activeTab === 'explore') {
    const progressText = `漫游太阳系 · ${selectedBody.term.zh} (${touredIds.length}/${SOLAR_BODIES.length})`;
    if (subStep === 0) {
      panelGuideTarget = 'speak-story';
      guideInfo = {
        stepLabelZh: `听${selectedBody.term.zh}讲中文故事`,
        progressText,
        activeTargetId: `solar-story-${selectedBody.id}`,
      };
    } else if (subStep === 1) {
      panelGuideTarget = 'speak-follow';
      guideInfo = {
        stepLabelZh: `跟我慢速念 ${selectedBody.term.en}`,
        progressText,
        activeTargetId: `solar-follow-${selectedBody.id}`,
      };
    } else if (subStep === 2) {
      panelGuideTarget = 'experiment';
      guideInfo = {
        stepLabelZh: `做实验：${selectedBody.experiment.buttonLabel}`,
        progressText,
        activeTargetId: `solar-experiment-${selectedBody.id}`,
      };
    } else if (subStep === 3) {
      panelGuideTarget = 'jump';
      guideInfo = {
        stepLabelZh: `小宇航员在${selectedBody.term.zh}跳一跳`,
        progressText,
        activeTargetId: `solar-jump-${selectedBody.id}`,
      };
    } else if (!isTourFinished) {
      dockGuideId = nextBody.id;
      guideInfo = {
        stepLabelZh: `飞往下一颗星球：${nextBody.term.zh}`,
        progressText,
        activeTargetId: `solar-dock-${nextBody.id}`,
      };
    } else {
      if (onSwitchToGalaxy) {
        finishGalaxyGuide = true;
      } else {
        dockGuideId = selectedBody.id;
      }
      guideInfo = {
        stepLabelZh: '太阳系漫游完成，准备前往银河系',
        progressText,
        activeTargetId: `solar-finish-${selectedBody.id}`,
      };
    }
  } else {
    guideInfo = getQuizGuide(SOLAR_QUIZZES, quizIndex, quizStatus);
  }

  // 上报最新引导状态给 App 底部领航条
  useEffect(() => {
    onGuideStepChangeRef.current?.(guideInfo);
  }, [
    guideInfo.stepLabelZh,
    guideInfo.progressText,
    guideInfo.activeTargetId,
    guideInfo.action,
    guideInfo.awaitingAnswer,
  ]);

  // 暴露给 Space 空格键与自动连读的步进接口
  const triggerGuidedStep = useCallback((): 'advanced' | 'finished' => {
    if (activeTab === 'quiz') {
      if (quizStatus === 'correct') {
        if (quizIndex < SOLAR_QUIZZES.length - 1) {
          handleNextQuiz();
        } else {
          handleRestartQuiz();
        }
      } else {
        audioService.playSfx('tap');
        audioService.speakZh(currentQuiz.questionZh);
      }
      return 'advanced';
    }

    if (subStep === 0) {
      audioService.playSfx('tap');
      audioService.speakZh(
        `${selectedBody.term.zh}，${selectedBody.shortTitle}。${selectedBody.storyZh}`
      );
      setSubStep(1);
      return 'advanced';
    }

    if (subStep === 1) {
      progressService.recordEnglishRead({
        id: selectedBody.id,
        project: 'solar',
        zh: selectedBody.term.zh,
        pinyin: selectedBody.term.pinyin,
        en: selectedBody.term.en,
        color: selectedBody.primaryColor,
      });
      audioService.playSfx('sparkle');
      audioService.speakFollowAlong(selectedBody.term.zh, selectedBody.term.en);
      setSubStep(2);
      return 'advanced';
    }

    if (subStep === 2) {
      handleTriggerExperiment();
      return 'advanced';
    }

    if (subStep === 3) {
      handleTriggerJump();
      return 'advanced';
    }

    // subStep === 4：飞往下一颗星球或结束太阳系一轮漫游
    if (isTourFinished) {
      audioService.playSfx('celebrate');
      return 'finished';
    }

    if (jumpTimerRef.current !== null) {
      window.clearTimeout(jumpTimerRef.current);
      jumpTimerRef.current = null;
    }
    setIsJumping(false);
    setSelectedId(nextBody.id);
    setFocusNonce((n) => n + 1);
    clearExperiment();
    setSubStep(0);
    setTouredIds((prev) => (prev.includes(nextBody.id) ? prev : [...prev, nextBody.id]));
    audioService.playSfx('select');
    audioService.speakZh(`下一站，去看看${nextBody.term.zh}，${nextBody.term.en}！`);
    return 'advanced';
  }, [
    activeTab,
    quizStatus,
    quizIndex,
    currentQuiz,
    handleNextQuiz,
    handleRestartQuiz,
    subStep,
    selectedBody,
    clearExperiment,
    handleTriggerExperiment,
    handleTriggerJump,
    isTourFinished,
    nextBody,
  ]);

  useImperativeHandle(
    guideRef,
    () => ({
      triggerGuidedStep,
    }),
    [triggerGuidedStep]
  );

  return (
    <section className="solar-explorer" aria-labelledby="explorer-heading">
      <ExplorerHeader
        title="漫游太阳系"
        count={unlockedSolarCount}
        total={SOLAR_BODIES.length}
        exploreLabel="星球实验室"
        quizLabel="寻宝小问答"
        quizzes={SOLAR_QUIZZES}
        mode={activeTab}
        onChange={handleChangeTab}
      />

      <div className="solar-workspace">
        <div className="solar-stage-column">
          <SolarCanvas
            bodies={SOLAR_BODIES}
            selectedId={selectedId}
            focusNonce={focusNonce}
            onSelectBody={handleSelectBody}
            activeExperiment={activeExperiment}
            quizFeedback={quizFeedback}
            isQuizMode={activeTab === 'quiz'}
          />

          <nav className="solar-dock" aria-label="十二天体快捷飞船导览栏">
            {SOLAR_BODIES.map((body) => {
              const isSelected = body.id === selectedId;
              const isGuideTarget = dockGuideId === body.id;
              const hasBadge = Boolean(
                progress.badges[`solar:${body.id}`] ?? progress.badges[body.id]
              );
              return (
                <button
                  key={body.id}
                  type="button"
                  className={`solar-dock-btn${isSelected ? ' is-selected' : ''}`}
                  aria-pressed={isSelected}
                  data-guide-active={isGuideTarget ? 'true' : undefined}
                  onClick={() => handleSelectBody(body.id)}
                >
                  <PlanetThumbIcon body={body} size={28} />
                  <span className="solar-dock-names">
                    <span className="solar-dock-zh">
                      {body.term.zh}
                      {hasBadge ? ' ★' : ''}
                    </span>
                    <span className="solar-dock-en">{body.term.en}</span>
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <SolarLabPanel
          bodies={SOLAR_BODIES}
          selectedBody={selectedBody}
          activeTab={activeTab}
          onChangeTab={handleChangeTab}
          onTriggerExperiment={handleTriggerExperiment}
          experimentHintVisible={activeExperiment !== null}
          isJumping={isJumping}
          onTriggerJump={handleTriggerJump}
          activeGuideTarget={panelGuideTarget}
          onBilingualAction={handleBilingualAction}
          quizzes={SOLAR_QUIZZES}
          quizIndex={quizIndex}
          quizStatus={quizStatus}
          quizMessage={quizMessage}
          quizSelectedOptionId={quizStatus === 'idle' ? null : quizFeedback?.targetId ?? null}
          onAnswerQuiz={handleAnswerQuiz}
          onNextQuiz={handleNextQuiz}
          onRestartQuiz={handleRestartQuiz}
        />
      </div>
      {(onBackHome || onSwitchToGalaxy) && (
        <div className="explorer-links">
          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
            >
              🏠 返回基地
            </button>
          )}
          {onSwitchToGalaxy && (
            <button
              type="button"
              data-guide-active={finishGalaxyGuide ? 'true' : undefined}
              onClick={onSwitchToGalaxy}
            >
              🌌 去银河系
            </button>
          )}
        </div>
      )}
    </section>
  );
}
