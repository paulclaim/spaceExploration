import { useEffect, useRef, useState } from 'react';
import type { BilingualTerm, SpaceQuizItem } from '../types/space';
import { shuffleOptions } from '../utils/quiz';
import { SpaceIcon } from './SpaceIcon';

interface QuizPanelProps<T> {
  quiz: SpaceQuizItem;
  index: number;
  total: number;
  choices: T[];
  renderIcon: (item: T) => React.ReactNode;
  status: 'idle' | 'correct' | 'wrong';
  message: string;
  selectedId: string | null;
  onSpeak: () => void;
  onAnswer: (id: string) => void;
  onNext: () => void;
  onRestart: () => void;
  onExplore: () => void;
}

export function QuizPanel<T extends { id: string; term: BilingualTerm }>({
  quiz, index, total, choices, renderIcon, status, message, selectedId,
  onSpeak, onAnswer, onNext, onRestart, onExplore,
}: QuizPanelProps<T>): React.JSX.Element {
  // 父级以题目 id 为 key，答错、重读和进度更新时保留原有选项位置。
  const [options] = useState(() => shuffleOptions(quiz.options));
  const solved = status === 'correct';
  const last = index === total - 1;
  const panel = useRef<HTMLElement>(null);
  const feedback = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = status === 'idle' ? panel.current : feedback.current;
    const available = panel.current?.closest('main')?.clientHeight ?? Infinity;
    if (status === 'idle' && panel.current && panel.current.offsetHeight > available) {
      panel.current.scrollIntoView({ block: 'start' });
      return;
    }
    target?.scrollIntoView({ block: 'nearest' });
  }, [status, selectedId]);

  return (
    <section className="quiz-panel" ref={panel} aria-label="寻宝问答">
      <div className="quiz-heading">
        <strong>第 {index + 1} / {total} 题</strong>
        <button type="button" data-guide-active={!solved || undefined} onClick={onSpeak}>
          <SpaceIcon name="sound" size={18} /> 读题目
        </button>
      </div>
      <h2>{quiz.questionZh}</h2>
      <p className="quiz-tip">点图上的目标，或选一个答案吧！</p>
      <div className="quiz-options">
        {options.map((id) => {
          const item = choices.find((choice) => choice.id === id);
          if (!item) return null;
          const chosen = selectedId === id;
          return (
            <button
              key={id}
              type="button"
              className={chosen ? (solved ? 'is-correct' : 'is-wrong') : undefined}
              disabled={solved}
              onClick={() => onAnswer(id)}
            >
              {renderIcon(item)}
              <span>
                {item.term.zh}
                <span lang="en">{item.term.en}</span>
              </span>
              {chosen && <strong aria-label={solved ? '答对了' : '再试试'}>{solved ? '✓' : '×'}</strong>}
            </button>
          );
        })}
      </div>
      {message && (
        <div ref={feedback} className={`quiz-feedback ${solved ? 'is-correct' : 'is-wrong'}`}>
          <p role="status">{message}</p>
          {solved && (
            <div className="quiz-actions">
              <button type="button" data-guide-active="true" onClick={last ? onRestart : onNext}>
                {last ? '再玩一轮' : '下一题'} <SpaceIcon name="next" size={18} />
              </button>
              {last && <button type="button" onClick={onExplore}>继续探索</button>}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
