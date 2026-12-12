import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { BilingualTerm, SpaceModuleId } from '../types/space';
import { audioService, useAudioState } from '../services/audioService';
import { progressService, useExplorerProgress } from '../services/progressService';

export type BilingualCardAction = 'speak-story' | 'speak-en' | 'speak-follow';

export interface BilingualCardProps {
  badgeId: string;
  project: SpaceModuleId;
  term: BilingualTerm;
  shortTitle: string;
  storyZh: string;
  color: string;
  activeGuideTarget?: BilingualCardAction | null;
  onActionTriggered?: (action: BilingualCardAction) => void;
}

export function BilingualCard({
  badgeId,
  project,
  term,
  shortTitle,
  storyZh,
  color,
  activeGuideTarget = null,
  onActionTriggered,
}: BilingualCardProps): React.JSX.Element {
  const audioState = useAudioState();
  const progress = useExplorerProgress();
  const [starPopKey, setStarPopKey] = useState(0);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const cardId = useId();
  const storySource = `${cardId}:${badgeId}:story`;
  const wordSource = `${cardId}:${badgeId}:word`;
  const followSource = `${cardId}:${badgeId}:follow`;
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const badgeRecord = progress.badges[badgeId];
  const learnedCount = badgeRecord?.learnedEnCount ?? 0;
  const prevBadgeStateRef = useRef<{ badgeId: string; count: number }>({
    badgeId,
    count: learnedCount,
  });
  const suppressExternalBannerRef = useRef(false);

  const showTemporaryFeedback = useCallback((message: string, triggerStar: boolean): void => {
    if (feedbackTimerRef.current !== null) {
      clearTimeout(feedbackTimerRef.current);
    }
    if (triggerStar) {
      setStarPopKey((prev) => prev + 1);
    }
    setFeedbackMessage(message);
    feedbackTimerRef.current = setTimeout(() => {
      setFeedbackMessage('');
      feedbackTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    setFeedbackMessage('');
    prevBadgeStateRef.current = { badgeId, count: learnedCount };
    return () => {
      if (feedbackTimerRef.current !== null) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, [badgeId]);

  // 监听同一 badgeId 下跟读次数递增（支持外部空格键/自动连读触发）
  useEffect(() => {
    const prev = prevBadgeStateRef.current;
    if (prev.badgeId === badgeId && learnedCount > prev.count) {
      if (suppressExternalBannerRef.current) {
        suppressExternalBannerRef.current = false;
      } else {
        showTemporaryFeedback(
          `太棒啦！${term.en} 小星星点亮啦，跟读满 ${learnedCount} 次！`,
          true
        );
      }
    }
    prevBadgeStateRef.current = { badgeId, count: learnedCount };
  }, [badgeId, learnedCount, term.en, showTemporaryFeedback]);

  const handleSpeakStory = (): void => {
    onActionTriggered?.('speak-story');
    if (audioState.muted) {
      showTemporaryFeedback('当前已静音，点右上角语音开关即可收听故事。', false);
      return;
    }
    audioService.playSfx('tap');
    audioService.speakZh(`${term.zh}，${shortTitle}。${storyZh} 记忆口诀：${term.memoryTip}`, storySource);
    showTemporaryFeedback('正在为你朗读中文太空故事。', false);
  };

  const handleSpeakEnglish = (): void => {
    suppressExternalBannerRef.current = true;
    progressService.recordEnglishRead({
      id: badgeId,
      project,
      zh: term.zh,
      pinyin: term.pinyin,
      en: term.en,
      color,
    });
    onActionTriggered?.('speak-en');

    if (audioState.muted) {
      showTemporaryFeedback('已点亮小星星！打开右上角语音开关就能听英语发音。', true);
      return;
    }

    audioService.playSfx('sparkle');
    audioService.speakEnWord(term.en, false, wordSource);
    showTemporaryFeedback(`太棒啦！${term.en} 小星星点亮一次！`, true);
  };

  const handleFollowAlong = (): void => {
    suppressExternalBannerRef.current = true;
    progressService.recordEnglishRead({
      id: badgeId,
      project,
      zh: term.zh,
      pinyin: term.pinyin,
      en: term.en,
      color,
    });
    onActionTriggered?.('speak-follow');

    if (audioState.muted) {
      showTemporaryFeedback('已记录跟读小星星！打开右上角语音开关就能听慢速领读。', true);
      return;
    }

    audioService.playSfx('sparkle');
    audioService.speakFollowAlong(term.zh, term.en, followSource);
    showTemporaryFeedback(`跟着慢慢念：${term.en}，获得一颗学习小星星！`, true);
  };

  return (
    <section className="bilingual-card" aria-label={`${term.zh}双语点读卡`}>
      <div
        className="bilingual-card-accent-bar"
        style={{ background: color }}
        aria-hidden="true"
      />

      <header className="bilingual-card-header">
        <div className="bilingual-zh-block">
          <p className="bilingual-pinyin">{term.pinyin}</p>
          <div className="bilingual-zh-row">
            <h2 className="bilingual-zh-name">{term.zh}</h2>
            <p className="bilingual-short-title">{shortTitle}</p>
          </div>
        </div>

        <div
          key={starPopKey}
          className={`bilingual-star-badge ${starPopKey > 0 ? 'bilingual-star-badge--pop' : ''}`}
          aria-label={`英文跟读星星数量 ${learnedCount}`}
        >
          <span aria-hidden="true">⭐</span>
          <span className="tabular-count">跟读 {learnedCount} 次</span>
        </div>
      </header>

      <div className="bilingual-en-showcase">
        <span className="bilingual-en-word" lang="en">
          {term.en}
        </span>
        <span className="bilingual-phonetic" aria-label={`音标 ${term.phonetic}`}>
          {term.phonetic}
        </span>
      </div>

      <div className="bilingual-audio-actions" data-guide-view>
        <button
          type="button"
          className={`bilingual-audio-btn bilingual-audio-btn--zh${
            audioState.source === storySource ? ' is-speaking' : ''
          }`}
          data-guide-active={activeGuideTarget === 'speak-story' ? 'true' : undefined}
          onClick={handleSpeakStory}
        >
          <span aria-hidden="true">🔊</span>
          <span>听中文故事</span>
        </button>

        <button
          type="button"
          className={`bilingual-audio-btn bilingual-audio-btn--en${
            audioState.source === wordSource ? ' is-speaking' : ''
          }`}
          data-guide-active={activeGuideTarget === 'speak-en' ? 'true' : undefined}
          onClick={handleSpeakEnglish}
        >
          <span aria-hidden="true">🔤</span>
          <span>读英文单词</span>
        </button>

        <button
          type="button"
          className={`bilingual-audio-btn bilingual-audio-btn--slow${
            audioState.source === followSource ? ' is-speaking' : ''
          }`}
          data-guide-active={activeGuideTarget === 'speak-follow' ? 'true' : undefined}
          onClick={handleFollowAlong}
        >
          <span aria-hidden="true">🐢</span>
          <span>跟我慢速念</span>
        </button>
      </div>

      {feedbackMessage && (
        <div className="bilingual-star-toast" role="status" aria-live="polite">
          <span aria-hidden="true">✨</span>
          <span>{feedbackMessage}</span>
        </div>
      )}

      <p className="bilingual-story">{storyZh}</p>

      <p className="bilingual-memory-tip">记忆口诀：{term.memoryTip}</p>
    </section>
  );
}
