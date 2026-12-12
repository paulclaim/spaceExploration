import type { SpaceQuizItem } from '../types/space';
import { useExplorerProgress } from '../services/progressService';
import { SpaceIcon } from './SpaceIcon';

interface ExplorerHeaderProps {
  title: string;
  count: number;
  total: number;
  exploreLabel: string;
  quizLabel: string;
  quizzes: SpaceQuizItem[];
  mode: 'explore' | 'quiz';
  onChange: (mode: 'explore' | 'quiz') => void;
}

export function ExplorerHeader({
  title, count, total, exploreLabel, quizLabel, quizzes, mode, onChange,
}: ExplorerHeaderProps): React.JSX.Element {
  const { completedQuizzes } = useExplorerProgress();
  const solved = quizzes.filter((quiz) => completedQuizzes[quiz.id]).length;

  return (
    <header className="explorer-header">
      <div className="explorer-title">
        <h1 id="explorer-heading" tabIndex={-1}>{title}</h1>
        <span className="explorer-stars tabular-count">
          <SpaceIcon name="star" size={18} /> {count} / {total} 枚徽章
        </span>
      </div>
      <div className="explorer-modes" role="group" aria-label="学习模式切换">
        <button type="button" aria-pressed={mode === 'explore'} onClick={() => onChange('explore')}>
          <span aria-hidden="true">🔭</span> {exploreLabel}
        </button>
        <button type="button" aria-pressed={mode === 'quiz'} onClick={() => onChange('quiz')}>
          <span aria-hidden="true">🎯</span> {quizLabel} {solved}/{quizzes.length}
        </button>
      </div>
    </header>
  );
}
