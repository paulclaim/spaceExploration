import React from 'react';
import type { RocketStageStep } from '../../types/space';

export interface RocketStageBarProps {
  steps: RocketStageStep[];
  activeStepId: RocketStageStep['id'];
  activeGuideStageId?: RocketStageStep['id'] | null;
  onSelectStep: (step: RocketStageStep) => void;
  onSpeakAnalogy: (step: RocketStageStep) => void;
}

const STAGE_ICONS: Record<RocketStageStep['id'], string> = {
  liftoff: '🔥',
  orbit: '🛰️',
  landing: '🌕',
  return: '🪂',
};

export function RocketStageBar({
  steps,
  activeStepId,
  activeGuideStageId,
  onSelectStep,
  onSpeakAnalogy,
}: RocketStageBarProps): React.JSX.Element {
  const activeStep = steps.find((item) => item.id === activeStepId) ?? steps[0];

  return (
    <section
      className="rocket-stage-bar"
      aria-labelledby="rocket-stage-heading"
    >
      <div className="rocket-stage-header">
        <h2 id="rocket-stage-heading" className="rocket-stage-heading">
          火箭发射四步大冒险
        </h2>
        <button
          type="button"
          className="rocket-stage-speak-btn"
          onClick={() => onSpeakAnalogy(activeStep)}
        >
          🔊 听任务比喻
        </button>
      </div>

      <div
        className="rocket-stage-segmented"
        role="group"
        aria-label="火箭发射任务阶段穿梭条"
      >
        {steps.map((step) => {
          const isActive = step.id === activeStep.id;
          const isGuided = activeGuideStageId === step.id;
          return (
            <button
              key={step.id}
              type="button"
              className={`rocket-stage-btn${isActive ? ' is-active' : ''}`}
              aria-pressed={isActive}
              data-guide-active={isGuided ? 'true' : undefined}
              onClick={() => onSelectStep(step)}
            >
              <span className="rocket-stage-icon" aria-hidden="true">
                {STAGE_ICONS[step.id]}
              </span>
              <span className="rocket-stage-labels">
                <span className="rocket-stage-zh">
                  {step.stepNumber}. {step.titleZh}
                </span>
                <span className="rocket-stage-en" lang="en">
                  {step.enWord}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="rocket-stage-analogy" aria-live="polite">
        {activeStep.analogyZh}
      </p>
    </section>
  );
}
