import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { SolarBody } from '../../types/space';
import { SOLAR_BODIES, SOLAR_QUIZZES } from './solarData';
import { SolarCanvas } from './SolarCanvas';
import { SolarLabPanel, PlanetThumbIcon, type SolarPanelTab } from './SolarLabPanel';
import { audioService } from '../../services/audioService';
import { progressService, useExplorerProgress } from '../../services/progressService';
import './solar.css';

export { SOLAR_BODIES, SOLAR_QUIZZES } from './solarData';

export interface SolarExplorerProps {
  onBackHome?: () => void;
  onSwitchToGalaxy?: () => void;
}

export function SolarExplorer({
  onBackHome,
  onSwitchToGalaxy,
}: SolarExplorerProps): React.JSX.Element {
  const [selectedId, setSelectedId] = useState<string>('earth');
  const [focusNonce, setFocusNonce] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<SolarPanelTab>('explore');
  const [activeExperiment, setActiveExperiment] = useState<SolarBody['experiment'] | null>(null);

  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [quizStatus, setQuizStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [quizMessage, setQuizMessage] = useState<string>('');
  const [quizFeedback, setQuizFeedback] = useState<{
    targetId: string;
    correct: boolean;
    nonce: number;
  } | null>(null);

  const hintTimerRef = useRef<number | null>(null);
  const progress = useExplorerProgress();

  const selectedBody =
    SOLAR_BODIES.find((b) => b.id === selectedId) ?? SOLAR_BODIES[3];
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

  // 卸载时清理定时器和语音
  useEffect(() => {
    return () => {
      if (hintTimerRef.current !== null) {
        window.clearTimeout(hintTimerRef.current);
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
        window.setTimeout(() => {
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

  const handleSelectBody = useCallback(
    (id: string) => {
      if (activeTab === 'quiz') {
        handleAnswerQuiz(id);
        return;
      }
      setSelectedId(id);
      setFocusNonce((n) => n + 1);
      clearExperiment();
      audioService.playSfx('select');
    },
    [activeTab, clearExperiment, handleAnswerQuiz]
  );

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
  }, [clearExperiment, selectedBody]);

  const handleChangeTab = useCallback(
    (tab: SolarPanelTab) => {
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
    setQuizMessage('');
    audioService.playSfx('tap');
    audioService.speakZh(SOLAR_QUIZZES[nextIdx].questionZh);
  }, [quizIndex]);

  const handleRestartQuiz = useCallback(() => {
    setQuizIndex(0);
    setQuizStatus('idle');
    setQuizMessage('');
    audioService.playSfx('tap');
    audioService.speakZh(SOLAR_QUIZZES[0].questionZh);
  }, []);

  return (
    <section className="solar-explorer" aria-labelledby="solar-view-heading">
      <header className="solar-header">
        <div className="solar-header-main">
          <h1 id="solar-view-heading" tabIndex={-1} className="solar-view-title">
            漫游太阳系
          </h1>
          <p className="solar-view-subtitle">
            点击任意星球听故事学英语，已点亮 {unlockedSolarCount} / {SOLAR_BODIES.length} 枚太阳系徽章
          </p>
        </div>

        {(onBackHome || onSwitchToGalaxy) && (
          <div className="solar-header-actions">
            {onBackHome && (
              <button
                type="button"
                className="solar-nav-shortcut-btn"
                onClick={onBackHome}
              >
                🏠 返回基地
              </button>
            )}
            {onSwitchToGalaxy && (
              <button
                type="button"
                className="solar-nav-shortcut-btn"
                onClick={onSwitchToGalaxy}
              >
                🌌 去银河系
              </button>
            )}
          </div>
        )}
      </header>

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
              const hasBadge = Boolean(
                progress.badges[`solar:${body.id}`] ?? progress.badges[body.id]
              );
              return (
                <button
                  key={body.id}
                  type="button"
                  className={`solar-dock-btn${isSelected ? ' is-selected' : ''}`}
                  aria-pressed={isSelected}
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
          quizzes={SOLAR_QUIZZES}
          quizIndex={quizIndex}
          completedQuizzes={progress.completedQuizzes}
          quizStatus={quizStatus}
          quizMessage={quizMessage}
          onAnswerQuiz={handleAnswerQuiz}
          onNextQuiz={handleNextQuiz}
          onRestartQuiz={handleRestartQuiz}
        />
      </div>
    </section>
  );
}
