import { useEffect, useImperativeHandle, useState } from 'react';
import type {
  GuideStepInfo,
  GuidedExplorerHandle,
  SpaceModuleId,
} from '../types/space';
import { MissionArt, MissionSky } from './MissionArt';
import { SpaceIcon } from './SpaceIcon';
import { audioService } from '../services/audioService';
import {
  buildRankPraiseSpeech,
  getAstronautRank,
} from '../utils/astronautRank';

export interface MissionHomeProps {
  onEnterProject: (project: SpaceModuleId) => void;
  rocketCount: number;
  rocketTotal: number;
  solarCount: number;
  solarTotal: number;
  galaxyCount: number;
  galaxyTotal: number;
  totalEnglishReads: number;
  guideRef?: React.Ref<GuidedExplorerHandle>;
  onGuideStepChange?: (info: GuideStepInfo) => void;
}

const destinations = [
  { id: 'rocket', title: '发射大火箭', en: 'Rocket Lab', hint: '倒数三二一，点火升空！' },
  { id: 'solar', title: '漫游太阳系', en: 'Solar System', hint: '在哪颗星球上跳得最高？' },
  { id: 'galaxy', title: '穿越银河系', en: 'Milky Way', hint: '找找藏在银河里的黑洞！' },
] as const;

export function MissionHome({
  onEnterProject,
  rocketCount,
  rocketTotal,
  solarCount,
  solarTotal,
  galaxyCount,
  galaxyTotal,
  totalEnglishReads,
  guideRef,
  onGuideStepChange,
}: MissionHomeProps): React.JSX.Element {
  const [heardWelcome, setHeardWelcome] = useState(false);
  const totalUnlocked = rocketCount + solarCount + galaxyCount;
  const totalAll = rocketTotal + solarTotal + galaxyTotal;
  const rank = getAstronautRank(totalUnlocked, totalAll);
  const counts = { rocket: rocketCount, solar: solarCount, galaxy: galaxyCount };
  const totals = { rocket: rocketTotal, solar: solarTotal, galaxy: galaxyTotal };
  const next = destinations.find(({ id }) => counts[id] < totals[id]) ?? destinations[0];

  useEffect(() => {
    onGuideStepChange?.(heardWelcome ? {
      progressText: '探索基地 · 准备出发',
      stepLabelZh: `下一站，${next.title}！`,
      activeTargetId: `home-launch-${next.id}`,
    } : {
      progressText: '太空领航员',
      stepLabelZh: '选一站出发，或跟我一起探索吧！',
      activeTargetId: 'home-welcome',
      action: 'welcome',
    });
  }, [heardWelcome, next, onGuideStepChange]);

  const launch = (project: SpaceModuleId): void => {
    audioService.playSfx('rocket');
    onEnterProject(project);
  };

  useImperativeHandle(guideRef, () => ({
    triggerGuidedStep: () => {
      if (heardWelcome) {
        launch(next.id);
      } else {
        audioService.playSfx('sparkle');
        audioService.speakZh(
          `欢迎来到太空探索舱！我们可以发射大火箭，漫游太阳系，穿越银河系。一起出发去${next.title}吧！`
        );
        setHeardWelcome(true);
      }
      return 'advanced';
    },
  }));

  const handleSpeakRank = (): void => {
    audioService.playSfx('celebrate');
    audioService.speakZh(buildRankPraiseSpeech(totalUnlocked, totalAll, totalEnglishReads));
  };

  return (
    <div className="mission-home">
      <MissionSky />
      <section className="mission-hero" aria-labelledby="home-main-heading">
        <h1 id="home-main-heading" aria-label="今天去哪儿探险？" tabIndex={-1}>今天去哪儿探险？</h1>
        <button
          type="button"
          className="mission-rank-pill"
          onClick={handleSpeakRank}
          aria-label={`当前头衔 ${rank.titleZh}，已收集 ${totalUnlocked} 枚徽章，点击听嘉奖播报`}
        >
          <SpaceIcon name="medal" size={26} />
          <strong>{rank.titleZh}</strong>
          <span>
            {rank.nextRankBadges ? `再收集 ${rank.nextRankBadges - totalUnlocked} 枚徽章就升级啦`
              : totalUnlocked === totalAll ? '徽章集齐啦！' : `还差 ${totalAll - totalUnlocked} 枚就集齐啦`}
          </span>
          <SpaceIcon name="sound" size={18} />
        </button>
      </section>
      <section className="mission-portals" aria-label="选择太空探索舱门">
        {destinations.map(({id, title, en, hint}) => (
          <button
            type="button"
            key={id}
            className={`portal-card portal-card--${id}`}
            data-guide-active={heardWelcome && next.id === id ? 'true' : undefined}
            onClick={() => launch(id)}
            aria-label={`${title}，${en}，已收集 ${counts[id]} / ${totals[id]} 枚徽章，点击出发`}
          >
            <span className="portal-visual"><MissionArt project={id} /></span>
            <span className="portal-body">
              <span className="portal-heading">
                <span>
                  <strong>{title}</strong>
                  <span className="portal-en-name" lang="en">{en}</span>
                </span>
                <span className="portal-play"><SpaceIcon name="play" size={26} /></span>
              </span>
              <span className="portal-hint">{hint}</span>
              <span className="portal-progress">
                <SpaceIcon name="star" size={19} />
                <span className="tabular-count">{counts[id]} / {totals[id]}</span>
                <span className="portal-meter" aria-hidden="true">
                  {Array.from({ length: totals[id] }, (_, i) => (
                    <span key={i} className={i < counts[id] ? 'collected' : ''} />
                  ))}
                </span>
              </span>
            </span>
          </button>
        ))}
      </section>
    </div>
  );
}
