import React from 'react';
import { BilingualCard } from '../../components/BilingualCard';
import { InteractiveFactsList } from '../../components/InteractiveFactsList';
import type { GalaxyLandmark, SpaceQuizItem } from '../../types/space';
import { GalaxyLandmarkIcon } from './GalaxyLandmarkIcon';

export type GalaxyPanelGuideTarget =
  | { kind: 'bilingual'; action: 'speak-story' | 'speak-en' | 'speak-follow' }
  | { kind: 'experiment' }
  | { kind: 'landmark-chip'; landmarkId: string }
  | { kind: 'quiz-speak' }
  | { kind: 'quiz-next' }
  | { kind: 'quiz-restart' }
  | null;

export interface GalaxyPanelProps {
  landmarks: GalaxyLandmark[];
  selectedLandmark: GalaxyLandmark;
  unlockedBadgeIds: Record<string, boolean>;
  activeExperimentId: string | null;
  guideTarget?: GalaxyPanelGuideTarget;
  onBilingualAction?: (action: 'speak-story' | 'speak-en' | 'speak-follow') => void;
  onSelectLandmark: (landmarkId: string) => void;
  onRunExperiment: (landmark: GalaxyLandmark) => void;
  quizzes: SpaceQuizItem[];
  panelMode: 'explore' | 'quiz';
  onChangePanelMode: (mode: 'explore' | 'quiz') => void;
  currentQuizIndex: number;
  quizStatus: 'idle' | 'correct' | 'wrong';
  quizMessage?: string;
  quizSelectedOptionId: string | null;
  completedQuizIds: Record<string, boolean>;
  onSpeakQuiz: (quiz: SpaceQuizItem) => void;
  onSubmitQuizAnswer: (optionId: string) => void;
  onNextQuiz: () => void;
  onRestartQuizzes: () => void;
}

export function GalaxyPanel({
  landmarks,
  selectedLandmark,
  unlockedBadgeIds,
  activeExperimentId,
  guideTarget = null,
  onBilingualAction,
  onSelectLandmark,
  onRunExperiment,
  quizzes,
  panelMode,
  onChangePanelMode,
  currentQuizIndex,
  quizStatus,
  quizMessage = '',
  quizSelectedOptionId,
  completedQuizIds,
  onSpeakQuiz,
  onSubmitQuizAnswer,
  onNextQuiz,
  onRestartQuizzes,
}: GalaxyPanelProps): React.JSX.Element {
  const currentQuiz = quizzes[currentQuizIndex] ?? quizzes[0];
  const solvedCount = quizzes.filter((q) => completedQuizIds[q.id]).length;
  const isExperimentActive =
    activeExperimentId === selectedLandmark.experiment.id;
  const isLastQuiz = currentQuizIndex >= quizzes.length - 1;
  const bilingualGuideTarget =
    guideTarget?.kind === 'bilingual' ? guideTarget.action : null;

  return (
    <aside className="galaxy-panel" aria-label="银河奇观学习面板">
      <div
        className="galaxy-mode-switch"
        role="tablist"
        aria-label="学习模式切换"
      >
        <button
          type="button"
          role="tab"
          aria-selected={panelMode === 'explore'}
          className={`galaxy-mode-btn ${
            panelMode === 'explore' ? 'is-active' : ''
          }`}
          onClick={() => onChangePanelMode('explore')}
        >
          🔭 奇观小课堂
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={panelMode === 'quiz'}
          className={`galaxy-mode-btn ${
            panelMode === 'quiz' ? 'is-active' : ''
          }`}
          onClick={() => onChangePanelMode('quiz')}
        >
          🧭 寻宝问答 ({solvedCount}/{quizzes.length})
        </button>
      </div>

      {panelMode === 'explore' ? (
        <div className="galaxy-explore-body">
          <nav
            className="galaxy-landmark-nav"
            aria-label="银河系八大奇观快捷导航"
          >
            {landmarks.map((item) => {
              const isSelected = item.id === selectedLandmark.id;
              const isUnlocked = Boolean(unlockedBadgeIds[item.id]);
              const isGuidedChip =
                guideTarget?.kind === 'landmark-chip' &&
                guideTarget.landmarkId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`galaxy-landmark-chip ${
                    isSelected ? 'is-selected' : ''
                  }`}
                  aria-pressed={isSelected}
                  data-guide-active={isGuidedChip ? 'true' : undefined}
                  onClick={() => onSelectLandmark(item.id)}
                >
                  <GalaxyLandmarkIcon
                    landmarkId={item.id}
                    color={item.color}
                    size={26}
                  />
                  <span>{item.term.zh}</span>
                  {isUnlocked && (
                    <span
                      className="galaxy-landmark-star"
                      aria-label="已点亮徽章"
                    >
                      ★
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <BilingualCard
            badgeId={selectedLandmark.id}
            project="galaxy"
            term={selectedLandmark.term}
            shortTitle={selectedLandmark.shortTitle}
            storyZh={selectedLandmark.storyZh}
            color={selectedLandmark.color}
            activeGuideTarget={bilingualGuideTarget}
            onActionTriggered={onBilingualAction}
          />

          <section
            className="galaxy-panel-section"
            aria-label="动手小实验"
          >
            <button
              type="button"
              className={`galaxy-experiment-btn ${
                isExperimentActive ? 'is-running' : ''
              }`}
              style={{
                borderColor: selectedLandmark.color,
              }}
              data-guide-active={
                guideTarget?.kind === 'experiment' ? 'true' : undefined
              }
              onClick={() => onRunExperiment(selectedLandmark)}
            >
              🧪 {selectedLandmark.experiment.buttonLabel}
            </button>

            {isExperimentActive && (
              <p className="galaxy-experiment-hint" aria-live="polite">
                {selectedLandmark.experiment.activeHint}
              </p>
            )}
          </section>

          <div className="galaxy-panel-section">
            <InteractiveFactsList
              subjectZh={selectedLandmark.term.zh}
              titleZh="🔭 宇宙小百科（点一点听秘密）"
              facts={selectedLandmark.facts}
              accentColor={selectedLandmark.color}
            />
          </div>
        </div>
      ) : (
        <div className="galaxy-quiz-body" aria-live="polite">
          <div className="galaxy-quiz-topbar">
            <span className="galaxy-quiz-progress">
              第 {currentQuizIndex + 1} 题，共 {quizzes.length} 题
            </span>
            <button
              type="button"
              className="galaxy-quiz-speak-btn"
              data-guide-active={
                guideTarget?.kind === 'quiz-speak' ? 'true' : undefined
              }
              onClick={() => onSpeakQuiz(currentQuiz)}
            >
              🔊 读题目
            </button>
          </div>

          <h3 className="galaxy-quiz-question">{currentQuiz.questionZh}</h3>
          <p className="galaxy-quiz-tip">
            可以在星图画布上点一点找出来，也可以直接点下面的选项回答！
          </p>

          <div className="galaxy-quiz-options">
            {currentQuiz.options.map((optId) => {
              const optionLandmark = landmarks.find((lm) => lm.id === optId);
              if (!optionLandmark) {
                return null;
              }
              const isChosen = quizSelectedOptionId === optId;
              const isCorrectChoice =
                quizStatus === 'correct' &&
                (isChosen || optId === currentQuiz.targetId);
              const isWrongChoice = isChosen && quizStatus === 'wrong';

              return (
                <button
                  key={optId}
                  type="button"
                  disabled={quizStatus === 'correct'}
                  className={`galaxy-quiz-option-btn ${
                    isCorrectChoice ? 'is-correct' : ''
                  } ${isWrongChoice ? 'is-wrong' : ''}`}
                  onClick={() => onSubmitQuizAnswer(optId)}
                >
                  <GalaxyLandmarkIcon
                    landmarkId={optionLandmark.id}
                    color={optionLandmark.color}
                    size={32}
                  />
                  <span className="galaxy-quiz-option-text">
                    <span className="galaxy-quiz-option-zh">
                      {optionLandmark.term.zh}
                    </span>
                    <span className="galaxy-quiz-option-en">
                      {optionLandmark.term.en}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {quizStatus === 'correct' && (
            <div className="galaxy-quiz-feedback is-correct" role="status">
              <p>{quizMessage || currentQuiz.successSpeechZh}</p>
              <div className="galaxy-quiz-next-actions">
                {!isLastQuiz ? (
                  <button
                    type="button"
                    className="galaxy-quiz-next-btn"
                    data-guide-active={
                      guideTarget?.kind === 'quiz-next' ? 'true' : undefined
                    }
                    onClick={onNextQuiz}
                  >
                    下一题
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="galaxy-quiz-next-btn"
                      data-guide-active={
                        guideTarget?.kind === 'quiz-restart' ? 'true' : undefined
                      }
                      onClick={onRestartQuizzes}
                    >
                      再玩一轮
                    </button>
                    <button
                      type="button"
                      className="galaxy-quiz-secondary-btn"
                      onClick={() => onChangePanelMode('explore')}
                    >
                      回到奇观探索
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {quizStatus === 'wrong' && (
            <div className="galaxy-quiz-feedback is-wrong" role="status">
              <p>
                {quizMessage ||
                  '差一点点就答对啦！提示：去星图上看一看闪亮图标，再选一次试试！'}
              </p>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
