import React from 'react';
import type { ScaleStep } from '../../types/space';

export interface GalaxyScaleBarProps {
  steps: ScaleStep[];
  activeStepId: ScaleStep['id'];
  activeGuideScaleId?: ScaleStep['id'] | null;
  onSelectStep: (step: ScaleStep) => void;
  onSpeakAnalogy: (step: ScaleStep) => void;
}

const SCALE_ICONS: Record<ScaleStep['id'], string> = {
  earth: '💧',
  'solar-system': '☀️',
  'orion-arm': '✨',
  'milky-way': '🌀',
};

export function GalaxyScaleBar({
  steps,
  activeStepId,
  activeGuideScaleId,
  onSelectStep,
  onSpeakAnalogy,
}: GalaxyScaleBarProps): React.JSX.Element {
  const activeStep =
    steps.find((item) => item.id === activeStepId) ?? steps[steps.length - 1];

  return (
    <section
      className="galaxy-scale-bar"
      aria-labelledby="galaxy-scale-heading"
    >
      <div className="galaxy-scale-header">
        <h2 id="galaxy-scale-heading" className="galaxy-scale-heading">
          从地球拉远看银河
        </h2>
        <button
          type="button"
          className="galaxy-scale-speak-btn"
          onClick={() => onSpeakAnalogy(activeStep)}
        >
          🔊 听尺度比喻
        </button>
      </div>

      <div
        className="galaxy-scale-segmented"
        role="group"
        aria-label="宇宙尺度穿梭条"
      >
        {steps.map((step) => {
          const isActive = step.id === activeStep.id;
          const isGuided = activeGuideScaleId === step.id;
          return (
            <button
              key={step.id}
              type="button"
              className={`galaxy-scale-btn ${isActive ? 'is-active' : ''}`}
              aria-pressed={isActive}
              data-guide-active={isGuided ? 'true' : undefined}
              onClick={() => onSelectStep(step)}
            >
              <span className="galaxy-scale-icon" aria-hidden="true">
                {SCALE_ICONS[step.id]}
              </span>
              <span className="galaxy-scale-labels">
                <span className="galaxy-scale-zh">{step.titleZh}</span>
                <span className="galaxy-scale-en">{step.enWord}</span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="galaxy-scale-analogy" aria-live="polite">
        {activeStep.analogyZh}
      </p>
    </section>
  );
}
