import { useEffect, useRef, useState } from 'react';
import type {
  ExplorationTarget,
  GalaxyLandmark,
  RocketEquipment,
  SolarBody,
  SpaceModuleId,
} from '../types/space';
import { audioService } from '../services/audioService';
import { progressService, useExplorerProgress } from '../services/progressService';
import { RocketEquipIcon } from '../projects/rocket/RocketExplorer';
import { PlanetThumbIcon } from '../projects/solar/SolarExplorer';
import { GalaxyLandmarkIcon } from '../projects/galaxy/GalaxyExplorer';
import {
  buildRankPraiseSpeech,
  getAstronautRank,
} from '../utils/astronautRank';

export interface SpacePassportDialogProps {
  open: boolean;
  onClose: () => void;
  rocketEquipments: RocketEquipment[];
  solarBodies: SolarBody[];
  galaxyLandmarks: GalaxyLandmark[];
  onJumpToProject?: (project: SpaceModuleId, target: ExplorationTarget) => void;
}

export function SpacePassportDialog({
  open,
  onClose,
  rocketEquipments,
  solarBodies,
  galaxyLandmarks,
  onJumpToProject,
}: SpacePassportDialogProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pointerStartedOutsideRef = useRef(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progress = useExplorerProgress();

  const rocketUnlockedCount = rocketEquipments.filter((eq) =>
    Boolean(progress.badges[eq.id])
  ).length;
  const solarUnlockedCount = solarBodies.filter((body) =>
    Boolean(progress.badges[body.id])
  ).length;
  const galaxyUnlockedCount = galaxyLandmarks.filter((lm) =>
    Boolean(progress.badges[lm.id])
  ).length;
  const totalUnlockedCount =
    rocketUnlockedCount + solarUnlockedCount + galaxyUnlockedCount;
  const totalBadges =
    rocketEquipments.length + solarBodies.length + galaxyLandmarks.length;

  const rank = getAstronautRank(totalUnlockedCount, totalBadges);
  const remainingToNext =
    rank.nextRankBadges !== null
      ? Math.max(1, rank.nextRankBadges - totalUnlockedCount)
      : 0;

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
    if (
      typeof HTMLDialogElement !== 'undefined' &&
      'closedBy' in HTMLDialogElement.prototype
    ) {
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
      if (
        pointerStartedOutsideRef.current &&
        isOutsideDialog(event.clientX, event.clientY)
      ) {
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
    project: SpaceModuleId,
    zh: string,
    pinyin: string,
    en: string,
    color: string
  ): void => {
    audioService.playSfx('sparkle');
    audioService.speakFollowAlong(zh, en);
    progressService.recordEnglishRead({ id, project, zh, pinyin, en, color });
  };

  const handleSpeakRankAward = (): void => {
    audioService.playSfx('celebrate');
    audioService.speakZh(
      buildRankPraiseSpeech(
        totalUnlockedCount,
        totalBadges,
        progress.totalEnglishReads
      )
    );
  };

  const handleJumpMissing = (
    project: SpaceModuleId,
    targetId: string,
    targetZh: string
  ): void => {
    if (!onJumpToProject) return;
    audioService.playSfx('rocket');
    dialogRef.current?.close();
    onJumpToProject(project, { id: targetId, zh: targetZh });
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
              点击已点亮徽章再听中英文发音，点击未解锁徽章剪影就能直接出发寻找它！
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

        <section className="passport-rank-card" aria-label="宇航员头衔与嘉奖">
          <div className="passport-rank-identity">
            <span
              className="passport-rank-emblem"
              style={{
                borderColor: rank.badgeColor,
                backgroundColor: `${rank.badgeColor}22`,
              }}
              aria-hidden="true"
            >
              {rank.icon}
            </span>
            <div className="passport-rank-copy">
              <div className="passport-rank-title-row">
                <span className="passport-rank-zh">{rank.titleZh}</span>
                <span className="passport-rank-en" lang="en">
                  {rank.titleEn}
                </span>
              </div>
              <p className="passport-rank-next">
                {rank.nextTitleZh
                  ? `再集齐 ${remainingToNext} 枚徽章就能晋升为「${rank.nextTitleZh}」啦！`
                  : '太厉害了，你已经是全宇宙最高荣誉指挥官！'}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="passport-rank-btn"
            onClick={handleSpeakRankAward}
          >
            <span aria-hidden="true">🔊</span>
            <span>听嘉奖广播</span>
          </button>
        </section>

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

        <section className="passport-section" aria-labelledby="passport-rocket-heading">
          <h2 id="passport-rocket-heading" className="passport-section-title">
            发射大火箭徽章（{rocketUnlockedCount} / {rocketEquipments.length} 枚）
          </h2>

          <div className="passport-badge-grid">
            {rocketEquipments.map((eq) => {
              const unlocked = progress.badges[eq.id];
              if (unlocked) {
                return (
                  <button
                    key={eq.id}
                    type="button"
                    className="passport-badge-tile passport-badge-tile--unlocked"
                    onClick={() =>
                      handleBadgeSpeak(
                        eq.id,
                        'rocket',
                        eq.term.zh,
                        eq.term.pinyin,
                        eq.term.en,
                        eq.primaryColor
                      )
                    }
                    aria-label={`朗读火箭航天徽章 ${eq.term.zh} ${eq.term.en}`}
                  >
                    <RocketEquipIcon
                      equipmentId={eq.id}
                      primaryColor={eq.primaryColor}
                      accentColor={eq.accentColor}
                      size={38}
                    />
                    <span className="passport-badge-zh">{eq.term.zh}</span>
                    <span className="passport-badge-en" lang="en">
                      {eq.term.en}
                    </span>
                    <span className="passport-badge-hint tabular-count">
                      已跟读 {unlocked.learnedEnCount} 次
                    </span>
                  </button>
                );
              }

              if (onJumpToProject) {
                return (
                  <button
                    key={eq.id}
                    type="button"
                    className="passport-badge-tile passport-badge-tile--locked-btn"
                    onClick={() => handleJumpMissing('rocket', eq.id, eq.term.zh)}
                    aria-label={`去发射大火箭找找 ${eq.term.zh}`}
                  >
                    <span className="passport-badge-silhouette" aria-hidden="true">
                      <RocketEquipIcon
                        equipmentId={eq.id}
                        primaryColor={eq.primaryColor}
                        accentColor={eq.accentColor}
                        size={38}
                      />
                    </span>
                    <span className="passport-badge-zh">{eq.term.zh}</span>
                    <span className="passport-badge-hint">去火箭舱找找它 🚀</span>
                  </button>
                );
              }

              return (
                <div key={eq.id} className="passport-badge-tile">
                  <span className="passport-badge-silhouette" aria-hidden="true">
                    <RocketEquipIcon
                      equipmentId={eq.id}
                      primaryColor={eq.primaryColor}
                      accentColor={eq.accentColor}
                      size={38}
                    />
                  </span>
                  <span className="passport-badge-zh">{eq.term.zh}</span>
                  <span className="passport-badge-hint">去火箭舱找找它 🚀</span>
                </div>
              );
            })}
          </div>
        </section>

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
                    <PlanetThumbIcon body={body} size={38} />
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

              if (onJumpToProject) {
                return (
                  <button
                    key={body.id}
                    type="button"
                    className="passport-badge-tile passport-badge-tile--locked-btn"
                    onClick={() => handleJumpMissing('solar', body.id, body.term.zh)}
                    aria-label={`去太阳系找找 ${body.term.zh}`}
                  >
                    <span className="passport-badge-silhouette" aria-hidden="true">
                      <PlanetThumbIcon body={body} size={38} />
                    </span>
                    <span className="passport-badge-zh">{body.term.zh}</span>
                    <span className="passport-badge-hint">去太阳系找找它 🚀</span>
                  </button>
                );
              }

              return (
                <div key={body.id} className="passport-badge-tile">
                  <span className="passport-badge-silhouette" aria-hidden="true">
                    <PlanetThumbIcon body={body} size={38} />
                  </span>
                  <span className="passport-badge-zh">{body.term.zh}</span>
                  <span className="passport-badge-hint">去太阳系找找它 🚀</span>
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
                    <GalaxyLandmarkIcon
                      landmarkId={landmark.id}
                      color={landmark.color}
                      size={38}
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

              if (onJumpToProject) {
                return (
                  <button
                    key={landmark.id}
                    type="button"
                    className="passport-badge-tile passport-badge-tile--locked-btn"
                    onClick={() =>
                      handleJumpMissing('galaxy', landmark.id, landmark.term.zh)
                    }
                    aria-label={`去银河系找找 ${landmark.term.zh}`}
                  >
                    <span className="passport-badge-silhouette" aria-hidden="true">
                      <GalaxyLandmarkIcon
                        landmarkId={landmark.id}
                        color={landmark.color}
                        size={38}
                      />
                    </span>
                    <span className="passport-badge-zh">{landmark.term.zh}</span>
                    <span className="passport-badge-hint">去银河系找找它 🚀</span>
                  </button>
                );
              }

              return (
                <div key={landmark.id} className="passport-badge-tile">
                  <span className="passport-badge-silhouette" aria-hidden="true">
                    <GalaxyLandmarkIcon
                      landmarkId={landmark.id}
                      color={landmark.color}
                      size={38}
                    />
                  </span>
                  <span className="passport-badge-zh">{landmark.term.zh}</span>
                  <span className="passport-badge-hint">去银河系找找它 🚀</span>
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
