export interface SpaceGuideBarProps {
  ref?: React.Ref<HTMLElement>;
  progressText: string;
  stepLabelZh: string;
  autoPlay: boolean;
  nextStepDisabled?: boolean;
  onNextStep: () => void;
  onToggleAutoPlay: () => void;
}

export function SpaceGuideBar({
  ref,
  progressText,
  stepLabelZh,
  autoPlay,
  nextStepDisabled,
  onNextStep,
  onToggleAutoPlay,
}: SpaceGuideBarProps): React.JSX.Element {
  return (
    <aside ref={ref} className="space-guide-bar" aria-label="太空领航员引导控制台">
      <div className="space-guide-bar-inner">
        <div className="space-guide-status">
          <span className="space-guide-avatar" aria-hidden="true">
            👩‍🚀
          </span>
          <div className="space-guide-copy">
            <p className="space-guide-progress">{progressText}</p>
            <p className="space-guide-instruction">{stepLabelZh}</p>
          </div>
        </div>

        <div className="space-guide-controls">
          <button
            type="button"
            className="space-guide-next-btn"
            disabled={nextStepDisabled}
            onClick={onNextStep}
            aria-label={`下一步：${stepLabelZh}，也可按空格键 Space`}
          >
            <span className="space-guide-btn-icon" aria-hidden="true">
              👆
            </span>
            <span>
              下一步<span className="guide-shortcut-hint">（空格键 Space）</span>
            </span>
          </button>

          <button
            type="button"
            className={`space-guide-auto-btn ${autoPlay ? 'space-guide-auto-btn--active' : ''}`}
            onClick={onToggleAutoPlay}
            aria-pressed={autoPlay}
            aria-label={autoPlay ? '暂停自动连读' : '开启自动连读'}
          >
            <span aria-hidden="true">{autoPlay ? '⏸' : '▶'}</span>
            <span>{autoPlay ? '暂停连读' : '自动连读'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
