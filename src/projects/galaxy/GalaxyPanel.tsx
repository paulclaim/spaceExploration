import React from 'react';
import { QuizPanel } from '../../components/QuizPanel';
import { BilingualCard } from '../../components/BilingualCard';
import { InteractiveFactsList } from '../../components/InteractiveFactsList';
import type { GalaxyLandmark, SpaceQuizItem } from '../../types/space';
import { GalaxyLandmarkIcon } from './GalaxyLandmarkIcon';

export type GalaxyPanelGuideTarget =
  | { kind: 'bilingual'; action: 'speak-story' | 'speak-en' | 'speak-follow' }
  | { kind: 'experiment' }
  | { kind: 'landmark-chip'; landmarkId: string }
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
  onSpeakQuiz,
  onSubmitQuizAnswer,
  onNextQuiz,
  onRestartQuizzes,
}: GalaxyPanelProps): React.JSX.Element {
  const currentQuiz = quizzes[currentQuizIndex] ?? quizzes[0];
  const isExperimentActive =
    activeExperimentId === selectedLandmark.experiment.id;
  const bilingualGuideTarget =
    guideTarget?.kind === 'bilingual' ? guideTarget.action : null;

  return (
    <aside className="galaxy-panel" aria-label="银河奇观学习面板">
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
              data-experiment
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
        <QuizPanel
          key={currentQuiz.id}
          quiz={currentQuiz}
          index={currentQuizIndex}
          total={quizzes.length}
          choices={landmarks}
          renderIcon={(item) => (
            <GalaxyLandmarkIcon landmarkId={item.id} color={item.color} size={38} />
          )}
          status={quizStatus}
          selectedId={quizSelectedOptionId}
          message={quizMessage}
          onSpeak={() => onSpeakQuiz(currentQuiz)}
          onAnswer={onSubmitQuizAnswer}
          onNext={onNextQuiz}
          onRestart={onRestartQuizzes}
          onExplore={() => onChangePanelMode('explore')}
        />
      )}
    </aside>
  );
}
