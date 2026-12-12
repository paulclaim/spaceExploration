import React from 'react';
import { QuizPanel } from '../../components/QuizPanel';
import { BilingualCard } from '../../components/BilingualCard';
import { InteractiveFactsList } from '../../components/InteractiveFactsList';
import type { RocketEquipment, SpaceQuizItem } from '../../types/space';
import { RocketEquipIcon } from './RocketEquipIcon';

export type RocketPanelGuideTarget =
  | { kind: 'bilingual'; action: 'speak-story' | 'speak-en' | 'speak-follow' }
  | { kind: 'experiment' }
  | { kind: 'equip-chip'; equipmentId: string }
  | null;

export interface RocketLabPanelProps {
  equipments: RocketEquipment[];
  selectedEquipment: RocketEquipment;
  unlockedBadgeIds: Record<string, boolean>;
  activeExperimentId: string | null;
  guideTarget?: RocketPanelGuideTarget;
  onBilingualAction?: (action: 'speak-story' | 'speak-en' | 'speak-follow') => void;
  onSelectEquipment: (equipmentId: string) => void;
  onRunExperiment: (equipment: RocketEquipment) => void;
  quizzes: SpaceQuizItem[];
  panelMode: 'explore' | 'quiz';
  onChangePanelMode: (mode: 'explore' | 'quiz') => void;
  currentQuizIndex: number;
  quizStatus: 'idle' | 'correct' | 'wrong';
  quizMessage: string;
  quizSelectedOptionId: string | null;
  onSpeakQuiz: (quiz: SpaceQuizItem) => void;
  onSubmitQuizAnswer: (optionId: string) => void;
  onNextQuiz: () => void;
  onRestartQuizzes: () => void;
}

export function RocketLabPanel({
  equipments,
  selectedEquipment,
  unlockedBadgeIds,
  activeExperimentId,
  guideTarget = null,
  onBilingualAction,
  onSelectEquipment,
  onRunExperiment,
  quizzes,
  panelMode,
  onChangePanelMode,
  currentQuizIndex,
  quizStatus,
  quizMessage,
  quizSelectedOptionId,
  onSpeakQuiz,
  onSubmitQuizAnswer,
  onNextQuiz,
  onRestartQuizzes,
}: RocketLabPanelProps): React.JSX.Element {
  const currentQuiz = quizzes[currentQuizIndex] ?? quizzes[0];
  const isExperimentActive = activeExperimentId === selectedEquipment.experiment.id;
  const bilingualGuideTarget =
    guideTarget?.kind === 'bilingual' ? guideTarget.action : null;

  return (
    <aside className="rocket-lab-panel" aria-label="航天实验室与装备寻宝">
      {panelMode === 'explore' ? (
        <div className="rocket-explore-body" aria-label="航天装备双语实验室">
          <nav
            className="rocket-equip-dock"
            aria-label="八大航天装备图形船坞导航"
          >
            {equipments.map((item) => {
              const isSelected = item.id === selectedEquipment.id;
              const isUnlocked = Boolean(unlockedBadgeIds[item.id]);
              const isGuidedChip =
                guideTarget?.kind === 'equip-chip' &&
                guideTarget.equipmentId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`rocket-equip-chip${isSelected ? ' is-selected' : ''}`}
                  aria-pressed={isSelected}
                  data-guide-active={isGuidedChip ? 'true' : undefined}
                  onClick={() => onSelectEquipment(item.id)}
                >
                  <RocketEquipIcon
                    equipmentId={item.id}
                    primaryColor={item.primaryColor}
                    accentColor={item.accentColor}
                    size={28}
                  />
                  <span className="rocket-equip-chip-text">
                    <span className="rocket-equip-chip-zh">{item.term.zh}</span>
                    {isUnlocked && (
                      <span
                        className="rocket-equip-star"
                        aria-label="已点亮徽章"
                      >
                        ★
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </nav>

          <BilingualCard
            badgeId={selectedEquipment.id}
            project="rocket"
            term={selectedEquipment.term}
            shortTitle={selectedEquipment.shortTitle}
            storyZh={selectedEquipment.storyZh}
            color={selectedEquipment.primaryColor}
            activeGuideTarget={bilingualGuideTarget}
            onActionTriggered={onBilingualAction}
          />

          <div className="rocket-lab-surface">
            <section className="rocket-panel-section is-first" aria-label="动手实验台">
              <h3 className="rocket-section-title">🧪 航天动手小实验</h3>
              <button
                type="button"
                data-experiment
                className={`rocket-experiment-btn${isExperimentActive ? ' is-running' : ''}`}
                style={{ borderColor: selectedEquipment.primaryColor }}
                data-guide-active={guideTarget?.kind === 'experiment' ? 'true' : undefined}
                onClick={() => onRunExperiment(selectedEquipment)}
              >
                <RocketEquipIcon
                  equipmentId={selectedEquipment.id}
                  primaryColor={selectedEquipment.primaryColor}
                  accentColor={selectedEquipment.accentColor}
                  size={28}
                />
                <span>{selectedEquipment.experiment.buttonLabel}</span>
              </button>

              {isExperimentActive && (
                <p className="rocket-experiment-hint" role="status" aria-live="polite">
                  {selectedEquipment.experiment.activeHint}
                </p>
              )}
            </section>

            <section className="rocket-panel-section" aria-label="航天小百科">
              <InteractiveFactsList
                subjectZh={selectedEquipment.term.zh}
                titleZh="🚀 航天小百科（点一点听秘密）"
                facts={selectedEquipment.facts}
                accentColor={selectedEquipment.primaryColor}
              />
            </section>
          </div>
        </div>
      ) : (
        <QuizPanel
          key={currentQuiz.id}
          quiz={currentQuiz}
          index={currentQuizIndex}
          total={quizzes.length}
          choices={equipments}
          renderIcon={(item) => (
            <RocketEquipIcon equipmentId={item.id} primaryColor={item.primaryColor} accentColor={item.accentColor} size={38} />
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
