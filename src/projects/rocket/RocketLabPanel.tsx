import React from 'react';
import { BilingualCard } from '../../components/BilingualCard';
import { InteractiveFactsList } from '../../components/InteractiveFactsList';
import type { RocketEquipment, SpaceQuizItem } from '../../types/space';
import { RocketEquipIcon } from './RocketEquipIcon';

export type RocketPanelGuideTarget =
  | { kind: 'bilingual'; action: 'speak-story' | 'speak-en' | 'speak-follow' }
  | { kind: 'experiment' }
  | { kind: 'equip-chip'; equipmentId: string }
  | { kind: 'quiz-speak' }
  | { kind: 'quiz-next' }
  | { kind: 'quiz-restart' }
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
  completedQuizIds: Record<string, boolean>;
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
  completedQuizIds,
  onSpeakQuiz,
  onSubmitQuizAnswer,
  onNextQuiz,
  onRestartQuizzes,
}: RocketLabPanelProps): React.JSX.Element {
  const currentQuiz = quizzes[currentQuizIndex] ?? quizzes[0];
  const solvedCount = quizzes.filter((q) => Boolean(completedQuizIds[q.id])).length;
  const isExperimentActive = activeExperimentId === selectedEquipment.experiment.id;
  const isLastQuiz = currentQuizIndex >= quizzes.length - 1;
  const bilingualGuideTarget =
    guideTarget?.kind === 'bilingual' ? guideTarget.action : null;

  return (
    <aside className="rocket-lab-panel" aria-label="航天实验室与装备寻宝">
      <div
        className="rocket-mode-switch"
        role="tablist"
        aria-label="学习模式切换"
      >
        <button
          type="button"
          role="tab"
          aria-selected={panelMode === 'explore'}
          className={`rocket-mode-btn${panelMode === 'explore' ? ' is-active' : ''}`}
          onClick={() => onChangePanelMode('explore')}
        >
          🚀 航天实验室
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={panelMode === 'quiz'}
          className={`rocket-mode-btn${panelMode === 'quiz' ? ' is-active' : ''}`}
          onClick={() => onChangePanelMode('quiz')}
        >
          🎯 装备寻宝（{solvedCount}/{quizzes.length}）
        </button>
      </div>

      {panelMode === 'explore' ? (
        <div className="rocket-explore-body" role="tabpanel" aria-label="航天装备双语实验室">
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
        <div className="rocket-quiz-body" role="tabpanel" aria-label="装备寻宝问答" aria-live="polite">
          <div className="rocket-quiz-topbar">
            <span className="rocket-quiz-progress tabular-count">
              第 {currentQuizIndex + 1} 题 / 共 {quizzes.length} 题
            </span>
            <button
              type="button"
              className="rocket-quiz-speak-btn"
              data-guide-active={guideTarget?.kind === 'quiz-speak' ? 'true' : undefined}
              onClick={() => onSpeakQuiz(currentQuiz)}
            >
              🔊 读题目
            </button>
          </div>

          <h3 className="rocket-quiz-question">{currentQuiz.questionZh}</h3>
          <p className="rocket-quiz-tip">
            可以在左侧太空任务图上点击装备图标，也可以点下面带图的大按钮回答！
          </p>

          <div className="rocket-quiz-options">
            {currentQuiz.options.map((optId) => {
              const optionEquip = equipments.find((eq) => eq.id === optId);
              if (!optionEquip) {
                return null;
              }
              const isChosen = quizSelectedOptionId === optId;
              const isCorrectChoice =
                quizStatus === 'correct' && optId === currentQuiz.targetId;
              const isWrongChoice = isChosen && quizStatus === 'wrong';

              return (
                <button
                  key={optId}
                  type="button"
                  disabled={quizStatus === 'correct'}
                  className={`rocket-quiz-option-btn${
                    isCorrectChoice ? ' is-correct' : ''
                  }${isWrongChoice ? ' is-wrong' : ''}`}
                  onClick={() => onSubmitQuizAnswer(optId)}
                >
                  <RocketEquipIcon
                    equipmentId={optionEquip.id}
                    primaryColor={optionEquip.primaryColor}
                    accentColor={optionEquip.accentColor}
                    size={34}
                  />
                  <span className="rocket-quiz-option-text">
                    <span className="rocket-quiz-option-zh">
                      {optionEquip.term.zh}
                    </span>
                    <span className="rocket-quiz-option-en" lang="en">
                      {optionEquip.term.en}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {quizMessage && (
            <div
              className={`rocket-quiz-feedback ${
                quizStatus === 'correct' ? 'is-correct' : 'is-wrong'
              }`}
              role="status"
            >
              <p>{quizMessage}</p>
              {quizStatus === 'correct' && (
                <div className="rocket-quiz-next-actions">
                  {!isLastQuiz ? (
                    <button
                      type="button"
                      className="rocket-quiz-next-btn"
                      data-guide-active={
                        guideTarget?.kind === 'quiz-next' ? 'true' : undefined
                      }
                      onClick={onNextQuiz}
                    >
                      🎉 太棒了！下一题
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="rocket-quiz-next-btn"
                        data-guide-active={
                          guideTarget?.kind === 'quiz-restart' ? 'true' : undefined
                        }
                        onClick={onRestartQuizzes}
                      >
                        🏆 再玩一轮
                      </button>
                      <button
                        type="button"
                        className="rocket-quiz-secondary-btn"
                        onClick={() => onChangePanelMode('explore')}
                      >
                        回到实验室
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
