import { useEffect, useRef, useState } from 'react';
import type { GalaxyLandmark, SolarBody } from '../types/space';
import { audioService } from '../services/audioService';
import { progressService, useExplorerProgress } from '../services/progressService';

export interface SpacePassportDialogProps {
  open: boolean;
  onClose: () => void;
  solarBodies: SolarBody[];
  galaxyLandmarks: GalaxyLandmark[];
}

export function SpacePassportDialog({
  open,
  onClose,
  solarBodies,
  galaxyLandmarks,
}: SpacePassportDialogProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pointerStartedOutsideRef = useRef(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progress = useExplorerProgress();

  const solarUnlockedCount = solarBodies.filter((body) => Boolean(progress.badges[body.id])).length;
  const galaxyUnlockedCount = galaxyLandmarks.filter((lm) => Boolean(progress.badges[lm.id])).length;
  const totalUnlockedCount = solarUnlockedCount + galaxyUnlockedCount;
  const totalBadges = solarBodies.length + galaxyLandmarks.length;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  // Safari 回退：当原生不支持 closedBy 属性时，在 pointerdown/pointerup 检测框外点击关闭
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    const isOutsideDialog = (clientX: number, clientY: number): boolean => {
      const rect = dialog.getBoundingClientRect();
      return (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      );
    };

    const handlePointerDown = (event: PointerEvent): void => {
      if (!dialog.open) return;
      pointerStartedOutsideRef.current = isOutsideDialog(event.clientX, event.clientY);
    };

    const handlePointerUp = (event: PointerEvent): void => {
      if (!dialog.open) return;
      if (pointerStartedOutsideRef.current && isOutsideDialog(event.clientX, event.clientY)) {
        dialog.close();
      }
      pointerStartedOutsideRef.current = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const handleCloseClick = (): void => {
    audioService.playSfx('tap');
    dialogRef.current?.close();
  };

  const handleBadgeSpeak = (
    id: string,
    project: 'solar' | 'galaxy',
    zh: string,
    pinyin: string,
    en: string,
    color: string
  ): void => {
    audioService.playSfx('sparkle');
    audioService.speakFollowAlong(zh, en);
    progressService.recordEnglishRead({ id, project, zh, pinyin, en, color });
  };

  const handleResetClick = (): void => {
    if (!confirmReset) {
      setConfirmReset(true);
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = setTimeout(() => {
        setConfirmReset(false);
        resetTimerRef.current = null;
      }, 3500);
      return;
    }

    if (resetTimerRef.current !== null) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    setConfirmReset(false);
    progressService.resetProgress();
    audioService.playSfx('tap');
  };

  const closedByProps = { closedby: 'any' } as React.HTMLAttributes<HTMLDialogElement>;

  return (
    <dialog
      ref={dialogRef}
      {...closedByProps}
      aria-labelledby="passport-title"
      className="passport-dialog"
      onClose={() => {
        setConfirmReset(false);
        onClose();
      }}
    >
      <div className="passport-inner">
        <header className="passport-header">
          <div className="passport-title-wrap">
            <h1 id="passport-title" className="passport-title">
              小小宇航员太空护照
            </h1>
            <p className="passport-summary-text">
              点击已经点亮的太空徽章，可以再听一遍中英文发音哦。
            </p>
          </div>

          <button
            type="button"
            className="passport-close-btn"
            onClick={handleCloseClick}
            aria-label="关闭太空护照"
          >
            ✕ 关闭
          </button>
        </header>

        <div className="passport-stats-banner">
          <div className="passport-stat-item">
            <span>已收集太空徽章</span>
            <span className="passport-stat-value tabular-count">
              {totalUnlockedCount} / {totalBadges}
            </span>
          </div>
          <div className="passport-stat-item">
            <span>累计英文跟读</span>
            <span className="passport-stat-value tabular-count">
              {progress.totalEnglishReads} 次
            </span>
          </div>
        </div>

        <section className="passport-section" aria-labelledby="passport-solar-heading">
          <h2 id="passport-solar-heading" className="passport-section-title">
            太阳系探索徽章（{solarUnlockedCount} / {solarBodies.length} 枚）
          </h2>

          <div className="passport-badge-grid">
            {solarBodies.map((body) => {
              const unlocked = progress.badges[body.id];
              if (unlocked) {
                return (
                  <button
                    key={body.id}
                    type="button"
                    className="passport-badge-tile passport-badge-tile--unlocked"
                    onClick={() =>
                      handleBadgeSpeak(
                        body.id,
                        'solar',
                        body.term.zh,
                        body.term.pinyin,
                        body.term.en,
                        body.primaryColor
                      )
                    }
                    aria-label={`朗读太阳系徽章 ${body.term.zh} ${body.term.en}`}
                  >
                    <span
                      className="passport-badge-orb"
                      style={{
                        background: `radial-gradient(circle at 35% 35%, #ffffff, ${body.primaryColor} 68%)`,
                        boxShadow: `0 0 12px ${body.primaryColor}80`,
                      }}
                      aria-hidden="true"
                    />
                    <span className="passport-badge-zh">{body.term.zh}</span>
                    <span className="passport-badge-en" lang="en">
                      {body.term.en}
                    </span>
                    <span className="passport-badge-hint tabular-count">
                      已跟读 {unlocked.learnedEnCount} 次
                    </span>
                  </button>
                );
              }

              return (
                <div key={body.id} className="passport-badge-tile">
                  <span className="passport-badge-orb passport-badge-orb--locked" aria-hidden="true" />
                  <span className="passport-badge-zh">{body.term.zh}</span>
                  <span className="passport-badge-hint">去太阳系找找它</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="passport-section" aria-labelledby="passport-galaxy-heading">
          <h2 id="passport-galaxy-heading" className="passport-section-title">
            银河系探索徽章（{galaxyUnlockedCount} / {galaxyLandmarks.length} 枚）
          </h2>

          <div className="passport-badge-grid">
            {galaxyLandmarks.map((landmark) => {
              const unlocked = progress.badges[landmark.id];
              if (unlocked) {
                return (
                  <button
                    key={landmark.id}
                    type="button"
                    className="passport-badge-tile passport-badge-tile--unlocked"
                    onClick={() =>
                      handleBadgeSpeak(
                        landmark.id,
                        'galaxy',
                        landmark.term.zh,
                        landmark.term.pinyin,
                        landmark.term.en,
                        landmark.color
                      )
                    }
                    aria-label={`朗读银河系徽章 ${landmark.term.zh} ${landmark.term.en}`}
                  >
                    <span
                      className="passport-badge-orb"
                      style={{
                        background: `radial-gradient(circle at 35% 35%, #ffffff, ${landmark.color} 68%)`,
                        boxShadow: `0 0 12px ${landmark.glowColor}`,
                      }}
                      aria-hidden="true"
                    />
                    <span className="passport-badge-zh">{landmark.term.zh}</span>
                    <span className="passport-badge-en" lang="en">
                      {landmark.term.en}
                    </span>
                    <span className="passport-badge-hint tabular-count">
                      已跟读 {unlocked.learnedEnCount} 次
                    </span>
                  </button>
                );
              }

              return (
                <div key={landmark.id} className="passport-badge-tile">
                  <span className="passport-badge-orb passport-badge-orb--locked" aria-hidden="true" />
                  <span className="passport-badge-zh">{landmark.term.zh}</span>
                  <span className="passport-badge-hint">去银河系找找它</span>
                </div>
              );
            })}
          </div>
        </section>

        <footer className="passport-footer">
          <p className="passport-footer-tip">探索记录会自动保存在这台设备上。</p>
          <button type="button" className="passport-reset-btn" onClick={handleResetClick}>
            {confirmReset ? '再点一次确认清空进度' : '重新开启收集记录'}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
