import { useEffect, useId, useState } from 'react';
import type { FunFactMetric } from '../types/space';
import { audioService, useAudioState } from '../services/audioService';

export interface InteractiveFactsListProps {
  subjectZh: string;
  titleZh?: string;
  facts: [FunFactMetric, FunFactMetric, FunFactMetric];
  accentColor?: string;
}

/**
 * 适龄可点读小百科列表：把原本静态的三行百科变成 5 岁孩子一点就会说话的大按钮。
 */
export function InteractiveFactsList({
  subjectZh,
  titleZh = '🌟 趣味小百科（点一点听秘密）',
  facts,
  accentColor = '#38BDF8',
}: InteractiveFactsListProps): React.JSX.Element {
  const audioState = useAudioState();
  const listId = useId();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [mutedHintVisible, setMutedHintVisible] = useState(false);

  useEffect(() => {
    setSelectedIndex(null);
    setMutedHintVisible(false);
  }, [subjectZh]);

  const handleSpeakFact = (index: number, fact: FunFactMetric, source: string): void => {
    setSelectedIndex(index);
    if (audioState.muted) {
      setMutedHintVisible(true);
      return;
    }
    setMutedHintVisible(false);
    audioService.playSfx('tap');
    audioService.speakZh(`${subjectZh}的小秘密：${fact.label}，${fact.value}！`, source);
  };

  return (
    <section className="interactive-facts-section" aria-label={`${subjectZh}趣味小百科`}>
      <h3 className="interactive-facts-heading">{titleZh}</h3>

      {mutedHintVisible && audioState.muted && (
        <p className="interactive-facts-muted-tip" role="status">
          当前已静音，点右上角语音开关就能收听小秘密。
        </p>
      )}

      <ul className="interactive-facts-list">
        {facts.map((fact, index) => {
          const isActive = selectedIndex === index;
          const source = `${listId}:${subjectZh}:${index}`;
          const isSpeakingNow = audioState.source === source;
          return (
            <li key={`${fact.label}-${index}`} className="interactive-facts-item">
              <button
                type="button"
                className={`interactive-fact-btn${isActive ? ' is-active' : ''}${
                  isSpeakingNow ? ' is-speaking' : ''
                }`}
                style={
                  isActive
                    ? { borderColor: accentColor }
                    : undefined
                }
                aria-pressed={isActive}
                onClick={() => handleSpeakFact(index, fact, source)}
              >
                <span
                  className="interactive-fact-num tabular-count"
                  style={{ backgroundColor: `${accentColor}26`, color: accentColor }}
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <span className="interactive-fact-text">
                  <span className="interactive-fact-label">{fact.label}</span>
                  <span className="interactive-fact-value">{fact.value}</span>
                </span>
                <span className="interactive-fact-speaker" aria-hidden="true">
                  {isSpeakingNow ? '🎵' : '🔊'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
