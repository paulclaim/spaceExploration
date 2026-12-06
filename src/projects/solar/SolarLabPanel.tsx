import React from 'react';
import type { SolarBody, SpaceQuizItem } from '../../types/space';
import { BilingualCard } from '../../components/BilingualCard';
import { audioService } from '../../services/audioService';

export type SolarPanelTab = 'explore' | 'quiz';

export type SolarGuidePanelTarget =
  | 'speak-story'
  | 'speak-en'
  | 'speak-follow'
  | 'experiment'
  | 'jump'
  | 'quiz-speak'
  | 'quiz-next'
  | null;

export interface PlanetThumbIconProps {
  body: SolarBody;
  size?: number;
}

/**
 * 具象微缩星球 SVG 图标，让 5 岁孩子不看字也能一眼认出每颗星球的样子
 */
export function PlanetThumbIcon({ body, size = 30 }: PlanetThumbIconProps): React.JSX.Element {
  const { id, primaryColor, accentColor } = body;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      aria-hidden="true"
      className="solar-thumb-svg"
    >
      {id === 'sun' && (
        <>
          <circle cx="18" cy="18" r="15" fill="rgba(255, 183, 3, 0.25)" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="18"
              y1="2"
              x2="18"
              y2="6"
              stroke="#FDE047"
              strokeWidth="2.2"
              strokeLinecap="round"
              transform={`rotate(${deg} 18 18)`}
            />
          ))}
          <circle cx="18" cy="18" r="10.5" fill={primaryColor} />
          <circle cx="15" cy="15" r="4" fill="#FFFBEB" opacity="0.7" />
        </>
      )}

      {id === 'mercury' && (
        <>
          <circle cx="18" cy="18" r="11" fill={primaryColor} />
          <circle cx="14" cy="14" r="2.6" fill="#57534E" opacity="0.65" />
          <circle cx="22" cy="20" r="2.1" fill="#57534E" opacity="0.55" />
          <circle cx="19" cy="12" r="1.5" fill={accentColor} opacity="0.7" />
        </>
      )}

      {id === 'venus' && (
        <>
          <circle cx="18" cy="18" r="12" fill={primaryColor} />
          <path
            d="M8 15 Q18 12 28 16"
            stroke={accentColor}
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M9 21 Q18 24 27 20"
            stroke={accentColor}
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
        </>
      )}

      {id === 'earth' && (
        <>
          <circle cx="18" cy="18" r="12" fill={primaryColor} />
          <path d="M11 13 Q15 10 18 15 T14 23 Z" fill={accentColor} />
          <path d="M21 12 Q26 14 25 22 Q20 20 21 12 Z" fill={accentColor} />
          <ellipse cx="15" cy="11" rx="5" ry="1.8" fill="#FFFFFF" opacity="0.82" />
        </>
      )}

      {id === 'moon' && (
        <>
          <circle cx="18" cy="18" r="10.5" fill={primaryColor} />
          <circle cx="14" cy="15" r="2.8" fill={accentColor} opacity="0.65" />
          <circle cx="21" cy="21" r="2.2" fill={accentColor} opacity="0.55" />
          <circle cx="21" cy="13" r="1.4" fill={accentColor} opacity="0.5" />
        </>
      )}

      {id === 'mars' && (
        <>
          <circle cx="18" cy="18" r="11.5" fill={primaryColor} />
          <ellipse cx="18" cy="7.8" rx="4.6" ry="1.8" fill="#F8FAFC" />
          <circle cx="14" cy="19" r="3" fill="#991B1B" opacity="0.45" />
        </>
      )}

      {id === 'jupiter' && (
        <>
          <circle cx="18" cy="18" r="13" fill={primaryColor} />
          <rect x="6" y="12" width="24" height="3" rx="1.5" fill={accentColor} opacity="0.85" />
          <rect x="6" y="19" width="24" height="3" rx="1.5" fill="#FDE68A" opacity="0.7" />
          <ellipse cx="22" cy="21.5" rx="3.5" ry="2.2" fill="#EF4444" />
        </>
      )}

      {id === 'saturn' && (
        <>
          <ellipse
            cx="18"
            cy="18"
            rx="16.5"
            ry="5.2"
            transform="rotate(-22 18 18)"
            fill="none"
            stroke={accentColor}
            strokeWidth="2.8"
          />
          <circle cx="18" cy="18" r="9" fill={primaryColor} />
          <path
            d="M5 23.2 A16.5 5.2 -22 0 0 31 12.8"
            fill="none"
            stroke="#FDE047"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      )}

      {id === 'uranus' && (
        <>
          <circle cx="18" cy="18" r="10.5" fill={primaryColor} />
          <ellipse
            cx="18"
            cy="18"
            rx="4.2"
            ry="15.5"
            transform="rotate(14 18 18)"
            fill="none"
            stroke={accentColor}
            strokeWidth="2.2"
          />
        </>
      )}

      {id === 'neptune' && (
        <>
          <circle cx="18" cy="18" r="11.5" fill={primaryColor} />
          <ellipse cx="15" cy="19" rx="3.2" ry="2" fill="#1E3A8A" opacity="0.8" />
          <path
            d="M10 14 Q18 12 26 14"
            stroke={accentColor}
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
        </>
      )}

      {id === 'pluto' && (
        <>
          <circle cx="18" cy="18" r="11" fill={primaryColor} />
          <path
            d="M18 23.5 C13 19.5 11.5 15.5 14.5 13.8 C16.3 12.8 17.5 14 18 15.1 C18.5 14 19.7 12.8 21.5 13.8 C24.5 15.5 23 19.5 18 23.5 Z"
            fill={accentColor}
          />
        </>
      )}

      {id === 'comet' && (
        <>
          <path
            d="M12 24 L30 7 L25 18 L15 26 Z"
            fill="rgba(147, 197, 253, 0.72)"
          />
          <path
            d="M11 23 L26 6 L19 15 Z"
            fill="rgba(254, 240, 138, 0.68)"
          />
          <circle cx="12" cy="24" r="5.5" fill="#E0F2FE" />
          <circle cx="12" cy="24" r="3" fill="#FFFFFF" />
        </>
      )}
    </svg>
  );
}

function formatJumpMeters(multiplier: number): string {
  if (multiplier >= 10) return `${multiplier.toFixed(0)} 米`;
  if (multiplier < 0.2) return `${(multiplier * 100).toFixed(0)} 厘米`;
  return `${Number(multiplier.toFixed(2))} 米`;
}

function getJumpBarRatio(multiplier: number): number {
  // 对数视觉映射，既能区分 0.04 米、1 米、2.6 米、6 米，也能合理展示 16 米和 200 米
  if (multiplier <= 0.1) return 6;
  const logScore = (Math.log10(multiplier * 10) / Math.log10(2000)) * 100;
  return Math.max(8, Math.min(100, Math.round(logScore)));
}

export interface SolarLabPanelProps {
  bodies: SolarBody[];
  selectedBody: SolarBody;
  activeTab: SolarPanelTab;
  onChangeTab: (tab: SolarPanelTab) => void;
  onTriggerExperiment: () => void;
  experimentHintVisible: boolean;
  isJumping: boolean;
  onTriggerJump: () => void;
  activeGuideTarget?: SolarGuidePanelTarget;
  onBilingualAction?: (action: 'speak-story' | 'speak-en' | 'speak-follow') => void;
  quizzes: SpaceQuizItem[];
  quizIndex: number;
  completedQuizzes: Record<string, boolean>;
  quizStatus: 'idle' | 'correct' | 'wrong';
  quizMessage: string;
  onAnswerQuiz: (optionId: string) => void;
  onNextQuiz: () => void;
  onRestartQuiz: () => void;
}

export function SolarLabPanel({
  bodies,
  selectedBody,
  activeTab,
  onChangeTab,
  onTriggerExperiment,
  experimentHintVisible,
  isJumping,
  onTriggerJump,
  activeGuideTarget = null,
  onBilingualAction,
  quizzes,
  quizIndex,
  completedQuizzes,
  quizStatus,
  quizMessage,
  onAnswerQuiz,
  onNextQuiz,
  onRestartQuiz,
}: SolarLabPanelProps): React.JSX.Element {
  const currentQuiz = quizzes[quizIndex] ?? quizzes[0];
  const completedCount = quizzes.filter((q) => Boolean(completedQuizzes[q.id])).length;
  const planetBarWidth = getJumpBarRatio(selectedBody.jumpMultiplier);
  const earthBarWidth = getJumpBarRatio(1.0);
  const jumpOffsetPx = Math.min(34, Math.max(4, Math.round(planetBarWidth * 0.34)));

  const cardGuideTarget =
    activeGuideTarget === 'speak-story' ||
    activeGuideTarget === 'speak-en' ||
    activeGuideTarget === 'speak-follow'
      ? activeGuideTarget
      : null;

  return (
    <aside className="solar-lab-panel" aria-label="太阳系探索实验室">
      <div className="solar-panel-tabs" role="tablist" aria-label="太阳系学习模式切换">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'explore'}
          className={`solar-tab-btn${activeTab === 'explore' ? ' is-active' : ''}`}
          onClick={() => onChangeTab('explore')}
        >
          🪐 星球实验室
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'quiz'}
          className={`solar-tab-btn${activeTab === 'quiz' ? ' is-active' : ''}`}
          onClick={() => onChangeTab('quiz')}
        >
          🎯 寻宝小问答（{completedCount}/{quizzes.length}）
        </button>
      </div>

      {activeTab === 'explore' ? (
        <div className="solar-explore-stack" role="tabpanel" aria-label="星球双语讲解与互动实验">
          <BilingualCard
            badgeId={selectedBody.id}
            project="solar"
            term={selectedBody.term}
            shortTitle={selectedBody.shortTitle}
            storyZh={selectedBody.storyZh}
            color={selectedBody.primaryColor}
            activeGuideTarget={cardGuideTarget}
            onActionTriggered={onBilingualAction}
          />

          <div className="solar-lab-surface">
            <section className="solar-panel-section is-first" aria-label="星球动手小实验">
              <h2 className="solar-section-title">🧪 动手小实验</h2>
              <button
                type="button"
                className="solar-experiment-btn"
                data-guide-active={activeGuideTarget === 'experiment' ? 'true' : undefined}
                onClick={onTriggerExperiment}
              >
                ✨ {selectedBody.experiment.buttonLabel}
              </button>
              {experimentHintVisible && (
                <p className="solar-experiment-hint" role="status">
                  {selectedBody.experiment.activeHint}
                </p>
              )}
            </section>

            <section className="solar-panel-section" aria-label="小宇航员跳一跳对比">
              <div className="solar-jump-header">
                <h2 className="solar-section-title">🦘 小宇航员跳一跳</h2>
                <button
                  type="button"
                  className="solar-jump-action-btn"
                  data-guide-active={activeGuideTarget === 'jump' ? 'true' : undefined}
                  onClick={onTriggerJump}
                >
                  🚀 跳一跳比比看
                </button>
              </div>

              <div className="solar-jump-stage">
                <div className="solar-jump-row">
                  <span className="solar-jump-label">地球家园</span>
                  <div className="solar-jump-track">
                    <div
                      className="solar-jump-bar is-earth"
                      style={{ width: `${earthBarWidth}%` }}
                    />
                  </div>
                  <span className="solar-jump-value">1 米</span>
                </div>

                <div className="solar-jump-row">
                  <span className="solar-jump-label">{selectedBody.term.zh}</span>
                  <div className="solar-jump-track">
                    <div
                      className="solar-jump-bar is-target"
                      style={{
                        width: `${planetBarWidth}%`,
                        backgroundColor: selectedBody.primaryColor,
                      }}
                    />
                    <span
                      className={`solar-astronaut-sprite${isJumping ? ' is-jumping' : ''}`}
                      style={
                        {
                          '--jump-lift': `-${jumpOffsetPx}px`,
                        } as React.CSSProperties
                      }
                      aria-hidden="true"
                    >
                      👨‍🚀
                    </span>
                  </div>
                  <span className="solar-jump-value">
                    {formatJumpMeters(selectedBody.jumpMultiplier)}
                  </span>
                </div>
              </div>

              <p className="solar-jump-note">{selectedBody.jumpNote}</p>
              <p className="solar-rocket-note">🚀 火箭时间：{selectedBody.rocketTimeNote}</p>
            </section>

            <section className="solar-panel-section" aria-label="星球趣味小百科">
              <h2 className="solar-section-title">🌟 趣味小百科</h2>
              <dl className="solar-facts-list">
                {selectedBody.facts.map((fact) => (
                  <div key={fact.label} className="solar-fact-row">
                    <dt className="solar-fact-label">{fact.label}</dt>
                    <dd className="solar-fact-value">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </div>
      ) : (
        <div className="solar-quiz-stack" role="tabpanel" aria-label="太阳系语音寻宝问答">
          <div className="solar-quiz-meta">
            <span>
              第 {quizIndex + 1} 题 / 共 {quizzes.length} 题
            </span>
            <span>已点亮 {completedCount} 颗寻宝星</span>
          </div>

          <h2 className="solar-quiz-question">{currentQuiz.questionZh}</h2>

          <div className="solar-quiz-voice-row">
            <button
              type="button"
              className="solar-quiz-speak-btn"
              data-guide-active={activeGuideTarget === 'quiz-speak' ? 'true' : undefined}
              onClick={() => audioService.speakZh(currentQuiz.questionZh)}
            >
              🔊 听题目语音
            </button>
            <span className="solar-quiz-tip">
              在左侧星图点星球，或按下方按钮答题：
            </span>
          </div>

          <div className="solar-quiz-options">
            {currentQuiz.options.map((optId) => {
              const body = bodies.find((b) => b.id === optId);
              if (!body) return null;
              const isSolvedTarget =
                quizStatus === 'correct' && optId === currentQuiz.targetId;
              return (
                <button
                  key={optId}
                  type="button"
                  className={`solar-quiz-option-btn${isSolvedTarget ? ' is-correct' : ''}`}
                  disabled={quizStatus === 'correct'}
                  onClick={() => onAnswerQuiz(optId)}
                >
                  <PlanetThumbIcon body={body} size={32} />
                  <span className="solar-quiz-option-text">
                    <span className="solar-quiz-option-zh">{body.term.zh}</span>
                    <span className="solar-quiz-option-en">{body.term.en}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {quizMessage && (
            <p
              className={`solar-quiz-feedback${
                quizStatus === 'correct' ? ' is-success' : ' is-retry'
              }`}
              role="status"
            >
              {quizMessage}
            </p>
          )}

          {quizStatus === 'correct' && (
            <div className="solar-quiz-next-row">
              {quizIndex < quizzes.length - 1 ? (
                <button
                  type="button"
                  className="solar-quiz-next-btn"
                  data-guide-active={activeGuideTarget === 'quiz-next' ? 'true' : undefined}
                  onClick={onNextQuiz}
                >
                  🎉 太棒了！下一题 ➜
                </button>
              ) : (
                <button
                  type="button"
                  className="solar-quiz-next-btn"
                  data-guide-active={activeGuideTarget === 'quiz-next' ? 'true' : undefined}
                  onClick={onRestartQuiz}
                >
                  🏆 全通关啦！再玩一次
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
