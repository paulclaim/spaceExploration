import type { GuideStepInfo } from '../types/space';
import { GuideRobot, SpaceIcon } from './SpaceIcon';

export interface SpaceGuideBarProps {
  action?: GuideStepInfo['action'];
  progressText: string;
  stepLabelZh: string;
  autoPlay: boolean;
  nextStepDisabled?: boolean;
  onNextStep: () => void;
  onToggleAutoPlay: () => void;
}

export function SpaceGuideBar({
  action,
  progressText,
  stepLabelZh,
  autoPlay,
  nextStepDisabled,
  onNextStep,
  onToggleAutoPlay,
}: SpaceGuideBarProps): React.JSX.Element {
  const labels = { welcome: '听启航广播', repeat: '再听题目', next: '下一题', restart: '再玩一轮' };
  const actionLabel = action ? labels[action] : '下一步';
  return (
    <aside className="space-guide-bar" aria-label="太空领航员引导控制台">
      <div className="space-guide-bar-inner">
        <div className="space-guide-status">
          <span className="space-guide-avatar" aria-hidden="true">
            <GuideRobot />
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
            aria-label={`${actionLabel}：${stepLabelZh}，也可按空格键 Space`}
          >
            <SpaceIcon name={action === 'welcome' || action === 'repeat' ? 'sound' : 'next'} size={20} />
            {actionLabel}
            <kbd className="guide-shortcut-hint">空格键</kbd>
          </button>

          <button
            type="button"
            className={`space-guide-auto-btn ${autoPlay ? 'space-guide-auto-btn--active' : ''}`}
            onClick={onToggleAutoPlay}
            aria-pressed={autoPlay}
            aria-label={autoPlay ? '暂停自动连读' : '开启自动连读'}
          >
            <SpaceIcon name={autoPlay ? 'pause' : 'play'} size={16} />
            <span>{autoPlay ? '暂停连读' : '自动连读'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
