import { useCallback, useEffect, useImperativeHandle, useState } from 'react';
import type {
  GuideStepInfo,
  GuidedExplorerHandle,
  SpaceModuleId,
} from '../types/space';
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

type HomeGuideStep = 'welcome' | 'launch-rocket' | 'launch-solar' | 'launch-galaxy';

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
  const [homeStep, setHomeStep] = useState<HomeGuideStep>('welcome');

  const totalUnlocked = rocketCount + solarCount + galaxyCount;
  const totalAll = rocketTotal + solarTotal + galaxyTotal;
  const rank = getAstronautRank(totalUnlocked, totalAll);

  const recommendedProject: SpaceModuleId =
    rocketCount < rocketTotal
      ? 'rocket'
      : solarCount < solarTotal
        ? 'solar'
        : 'galaxy';

  useEffect(() => {
    if (!onGuideStepChange) return;

    if (homeStep === 'welcome') {
      onGuideStepChange({
        progressText: '探索基地 · 准备起航',
        stepLabelZh: '先听启航广播，认识今天的三场太空大冒险',
        activeTargetId: 'home-welcome',
      });
      return;
    }

    if (homeStep === 'launch-rocket') {
      onGuideStepChange({
        progressText: '探索基地 · 下一站发射大火箭',
        stepLabelZh: '点击或按空格键出发去发射大火箭',
        activeTargetId: 'home-launch-rocket',
      });
      return;
    }

    if (homeStep === 'launch-galaxy') {
      onGuideStepChange({
        progressText: '探索基地 · 下一站银河系',
        stepLabelZh: '点击或按空格键出发去探索银河系',
        activeTargetId: 'home-launch-galaxy',
      });
      return;
    }

    onGuideStepChange({
      progressText: '探索基地 · 下一站太阳系',
      stepLabelZh: '点击或按空格键出发去探索太阳系',
      activeTargetId: 'home-launch-solar',
    });
  }, [homeStep, onGuideStepChange]);

  const rocketRatio =
    rocketTotal > 0 ? Math.min(100, Math.round((rocketCount / rocketTotal) * 100)) : 0;
  const solarRatio =
    solarTotal > 0 ? Math.min(100, Math.round((solarCount / solarTotal) * 100)) : 0;
  const galaxyRatio =
    galaxyTotal > 0 ? Math.min(100, Math.round((galaxyCount / galaxyTotal) * 100)) : 0;

  const handleSpeakWelcome = useCallback((): void => {
    audioService.playSfx('sparkle');
    audioService.speakZh(
      '欢迎来到小小宇航员太空探索舱！快选一扇舱门出发，发射大火箭，认识太阳系行星和闪亮银河系吧！'
    );
    if (recommendedProject === 'rocket') {
      setHomeStep('launch-rocket');
    } else if (recommendedProject === 'galaxy') {
      setHomeStep('launch-galaxy');
    } else {
      setHomeStep('launch-solar');
    }
  }, [recommendedProject]);

  const handleSpeakRank = useCallback((): void => {
    audioService.playSfx('celebrate');
    audioService.speakZh(
      buildRankPraiseSpeech(totalUnlocked, totalAll, totalEnglishReads)
    );
  }, [totalUnlocked, totalAll, totalEnglishReads]);

  const handleLaunchProject = useCallback(
    (project: SpaceModuleId): void => {
      audioService.playSfx('rocket');
      onEnterProject(project);
    },
    [onEnterProject]
  );

  useImperativeHandle(
    guideRef,
    () => ({
      triggerGuidedStep: () => {
        if (homeStep === 'welcome') {
          handleSpeakWelcome();
          return 'advanced';
        }
        if (homeStep === 'launch-rocket') {
          handleLaunchProject('rocket');
          return 'advanced';
        }
        if (homeStep === 'launch-galaxy') {
          handleLaunchProject('galaxy');
          return 'advanced';
        }
        handleLaunchProject('solar');
        return 'advanced';
      },
    }),
    [homeStep, handleSpeakWelcome, handleLaunchProject]
  );

  return (
    <div className="mission-home">
      <div className="mission-starfield-layer" aria-hidden="true">
        <svg
          className="mission-starfield-svg"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <defs>
            <radialGradient id="nebula-left" cx="20%" cy="22%" r="48%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#060B19" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="nebula-right" cx="84%" cy="32%" r="46%">
              <stop offset="0%" stopColor="#FFB703" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#060B19" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1440" height="900" fill="url(#nebula-left)" />
          <rect width="1440" height="900" fill="url(#nebula-right)" />
          <circle cx="140" cy="110" r="2.2" fill="#F4F7FF" opacity="0.85" />
          <circle cx="290" cy="70" r="1.6" fill="#7DD3FC" opacity="0.7" />
          <circle cx="460" cy="145" r="2.5" fill="#FDE68A" opacity="0.9" />
          <circle cx="680" cy="80" r="1.8" fill="#F4F7FF" opacity="0.65" />
          <circle cx="940" cy="115" r="2.4" fill="#F4F7FF" opacity="0.85" />
          <circle cx="1160" cy="78" r="1.8" fill="#7DD3FC" opacity="0.78" />
          <circle cx="1310" cy="180" r="2.6" fill="#FDE68A" opacity="0.82" />
          <circle cx="90" cy="360" r="1.8" fill="#F4F7FF" opacity="0.6" />
          <circle cx="1340" cy="430" r="2.1" fill="#F4F7FF" opacity="0.7" />
          <circle cx="210" cy="640" r="2.4" fill="#34D399" opacity="0.65" />
          <circle cx="720" cy="780" r="2" fill="#F4F7FF" opacity="0.75" />
          <circle cx="1220" cy="720" r="2.4" fill="#7DD3FC" opacity="0.8" />
          <path
            d="M-80 680 Q 420 510 760 650 T 1520 520"
            stroke="#38BDF8"
            strokeOpacity="0.14"
            strokeWidth="1.5"
            strokeDasharray="6 10"
          />
        </svg>
      </div>

      <div className="mission-home-content">
        <section className="mission-hero" aria-labelledby="home-main-heading">
          <h1 id="home-main-heading" className="mission-hero-title" tabIndex={-1}>
            小小宇航员太空探索舱
          </h1>
          <p className="mission-hero-subtitle">
            点一点火箭、星星和银河，听故事学英语，收集二十八枚闪亮太空徽章。
          </p>

          <div className="mission-hero-actions">
            <button
              type="button"
              className="mission-hero-voice-btn"
              data-guide-active={homeStep === 'welcome' ? 'true' : undefined}
              onClick={handleSpeakWelcome}
            >
              <span aria-hidden="true">🔊</span>
              <span>听启航广播</span>
            </button>

            <button
              type="button"
              className="mission-rank-pill"
              onClick={handleSpeakRank}
              aria-label={`当前头衔 ${rank.titleZh}，已收集 ${totalUnlocked} 枚徽章，点击听嘉奖播报`}
            >
              <span className="mission-rank-icon" aria-hidden="true">
                {rank.icon}
              </span>
              <span className="mission-rank-zh">{rank.titleZh}</span>
              <span className="mission-rank-en" lang="en">
                {rank.titleEn}
              </span>
              <span className="mission-rank-count tabular-count">
                {totalUnlocked}/{totalAll} 枚
              </span>
            </button>
          </div>
        </section>

        <section className="mission-portals" aria-label="选择太空探索舱门">
          <article className="portal-card portal-card--rocket">
            <div className="portal-visual" aria-hidden="true">
              <svg className="portal-visual-svg" viewBox="0 0 480 250" fill="none">
                <defs>
                  <radialGradient id="home-rocket-glow" cx="50%" cy="60%" r="55%">
                    <stop offset="0%" stopColor="#FFF7D6" />
                    <stop offset="42%" stopColor="#FB923C" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
                  </radialGradient>
                </defs>
                {/* 地球弧线与发射塔 */}
                <path
                  d="M-20 265 Q 240 185 500 265 L500 265 L-20 265 Z"
                  fill="#0284C7"
                  opacity="0.55"
                />
                <path
                  d="M-20 268 Q 240 192 500 268"
                  stroke="#38BDF8"
                  strokeWidth="3"
                  opacity="0.7"
                />
                <rect x="135" y="102" width="12" height="110" rx="3" fill="#64748B" />
                <line x1="147" y1="118" x2="184" y2="118" stroke="#94A3B8" strokeWidth="4" />
                <line x1="147" y1="154" x2="178" y2="154" stroke="#94A3B8" strokeWidth="3.5" />

                {/* 尾焰与烟云 */}
                <circle cx="218" cy="186" r="56" fill="url(#home-rocket-glow)" />
                <circle cx="192" cy="206" r="18" fill="#E2E8F0" opacity="0.55" />
                <circle cx="244" cy="204" r="20" fill="#F8FAFC" opacity="0.5" />
                <circle cx="218" cy="212" r="22" fill="#CBD5E1" opacity="0.48" />
                <path d="M201 154 L218 214 L235 154 Z" fill="#F97316" />
                <path d="M208 154 L218 196 L228 154 Z" fill="#FDE047" />

                {/* 运载火箭主体 */}
                <path d="M198 128 L180 156 L199 152 Z" fill="#EF4444" />
                <path d="M238 128 L256 156 L237 152 Z" fill="#EF4444" />
                <path
                  d="M218 42 C236 68 240 108 238 154 L198 154 C196 108 200 68 218 42 Z"
                  fill="#F8FAFC"
                />
                <path
                  d="M218 42 C228 56 234 72 236 86 L200 86 C202 72 208 56 218 42 Z"
                  fill="#EF4444"
                />
                <circle cx="218" cy="108" r="11" fill="#38BDF8" stroke="#1E3A8A" strokeWidth="3" />
                <circle cx="214" cy="104" r="3.5" fill="#E0F2FE" />

                {/* 轨道卫星与红月牙 */}
                <g transform="translate(364 82) rotate(-18)">
                  <rect x="-28" y="-7" width="16" height="14" rx="2" fill="#38BDF8" />
                  <rect x="12" y="-7" width="16" height="14" rx="2" fill="#38BDF8" />
                  <rect x="-9" y="-9" width="18" height="18" rx="4" fill="#FDE047" />
                </g>
                <circle cx="88" cy="64" r="14" fill="#CBD5E1" opacity="0.88" />
                <circle cx="83" cy="60" r="3" fill="#94A3B8" />
                <circle cx="322" cy="46" r="2.2" fill="#F4F7FF" />
                <circle cx="422" cy="140" r="2.5" fill="#FDE68A" />
              </svg>
            </div>

            <div className="portal-body">
              <div className="portal-heading-row">
                <h2 className="portal-title">发射大火箭</h2>
                <span className="portal-en-name" lang="en">
                  Rocket Lab
                </span>
              </div>
              <p className="portal-desc">
                倒数三二一点火冲上云霄，认识中国空间站、月球车、火星车与返回舱。
              </p>
            </div>

            <div className="portal-footer">
              <div className="portal-progress-row">
                <div className="portal-progress-label">
                  <span>火箭航天徽章进度</span>
                  <span className="tabular-count">
                    {rocketCount} / {rocketTotal}
                  </span>
                </div>
                <div className="portal-progress-track" aria-hidden="true">
                  <div
                    className="portal-progress-fill portal-progress-fill--rocket"
                    style={{ inlineSize: `${rocketRatio}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                className="portal-launch-btn portal-launch-btn--rocket"
                data-guide-active={homeStep === 'launch-rocket' ? 'true' : undefined}
                onClick={() => handleLaunchProject('rocket')}
              >
                <span aria-hidden="true">🔥</span>
                <span>出发去发射大火箭</span>
              </button>
            </div>
          </article>

          <article className="portal-card portal-card--solar">
            <div className="portal-visual" aria-hidden="true">
              <svg className="portal-visual-svg" viewBox="0 0 480 250" fill="none">
                <defs>
                  <radialGradient id="home-sun-glow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FFF7D6" />
                    <stop offset="48%" stopColor="#FFB703" />
                    <stop offset="100%" stopColor="#FB8500" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <ellipse
                  cx="175"
                  cy="128"
                  rx="110"
                  ry="48"
                  stroke="#94B3FF"
                  strokeOpacity="0.28"
                  strokeWidth="1.5"
                />
                <ellipse
                  cx="175"
                  cy="128"
                  rx="185"
                  ry="78"
                  stroke="#94B3FF"
                  strokeOpacity="0.22"
                  strokeWidth="1.5"
                  strokeDasharray="5 6"
                />
                <circle cx="175" cy="128" r="64" fill="url(#home-sun-glow)" opacity="0.48" />
                <circle cx="175" cy="128" r="34" fill="#FFB703" />
                <circle cx="163" cy="117" r="10" fill="#FFF3B0" opacity="0.65" />

                <circle cx="278" cy="108" r="14" fill="#38BDF8" />
                <path
                  d="M270 104 Q 278 100 285 107 Q 280 116 271 112 Z"
                  fill="#34D399"
                />

                <g transform="translate(362 146) rotate(-18)">
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="44"
                    ry="13"
                    stroke="#FDE68A"
                    strokeWidth="5"
                    strokeOpacity="0.72"
                  />
                  <circle cx="0" cy="0" r="19" fill="#F59E0B" />
                  <path
                    d="M-44 0 A 44 13 0 0 0 44 0"
                    stroke="#FEF3C7"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </g>

                <circle cx="72" cy="56" r="2.2" fill="#F4F7FF" />
                <circle cx="422" cy="54" r="2.5" fill="#FDE68A" />
                <circle cx="110" cy="206" r="1.8" fill="#7DD3FC" />
              </svg>
            </div>

            <div className="portal-body">
              <div className="portal-heading-row">
                <h2 className="portal-title">漫游太阳系</h2>
                <span className="portal-en-name" lang="en">
                  Solar System
                </span>
              </div>
              <p className="portal-desc">
                认识太阳公公和八大行星，比一比在星球上能跳多高，做做太空实验。
              </p>
            </div>

            <div className="portal-footer">
              <div className="portal-progress-row">
                <div className="portal-progress-label">
                  <span>太阳系徽章进度</span>
                  <span className="tabular-count">
                    {solarCount} / {solarTotal}
                  </span>
                </div>
                <div className="portal-progress-track" aria-hidden="true">
                  <div
                    className="portal-progress-fill portal-progress-fill--solar"
                    style={{ inlineSize: `${solarRatio}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                className="portal-launch-btn portal-launch-btn--solar"
                data-guide-active={homeStep === 'launch-solar' ? 'true' : undefined}
                onClick={() => handleLaunchProject('solar')}
              >
                <span aria-hidden="true">🚀</span>
                <span>出发去探索太阳系</span>
              </button>
            </div>
          </article>

          <article className="portal-card portal-card--galaxy">
            <div className="portal-visual" aria-hidden="true">
              <svg className="portal-visual-svg" viewBox="0 0 480 250" fill="none">
                <defs>
                  <radialGradient id="galaxy-core-glow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FFF7D6" />
                    <stop offset="45%" stopColor="#FFB703" stopOpacity="0.65" />
                    <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <g transform="translate(240 126) rotate(-14)">
                  <path
                    d="M 0 0 C 35 -36, 98 -44, 152 -16 C 194 6, 206 46, 174 72"
                    stroke="#38BDF8"
                    strokeOpacity="0.55"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 0 0 C -35 36, -98 44, -152 16 C -194 -6, -206 -46, -174 -72"
                    stroke="#A855F7"
                    strokeOpacity="0.52"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 0 0 C 42 28, 108 18, 148 -32"
                    stroke="#34D399"
                    strokeOpacity="0.38"
                    strokeWidth="8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 0 0 C -42 -28, -108 -18, -148 32"
                    stroke="#7DD3FC"
                    strokeOpacity="0.38"
                    strokeWidth="8"
                    strokeLinecap="round"
                  />
                  <circle cx="0" cy="0" r="56" fill="url(#galaxy-core-glow)" />
                  <circle cx="0" cy="0" r="14" fill="#FFFBEB" />

                  <circle cx="-86" cy="40" r="14" stroke="#FFB703" strokeWidth="2.5" strokeOpacity="0.7" />
                  <circle cx="-86" cy="40" r="5" fill="#FFB703" />
                </g>
                <circle cx="70" cy="48" r="2.4" fill="#F4F7FF" />
                <circle cx="404" cy="48" r="2.2" fill="#7DD3FC" />
                <circle cx="426" cy="202" r="2.5" fill="#FDE68A" />
                <circle cx="96" cy="204" r="2" fill="#A855F7" />
              </svg>
            </div>

            <div className="portal-body">
              <div className="portal-heading-row">
                <h2 className="portal-title">穿越银河系</h2>
                <span className="portal-en-name" lang="en">
                  Milky Way
                </span>
              </div>
              <p className="portal-desc">
                把镜头从地球一路拉远到银河大风车，看看太阳系的家与超级大黑洞。
              </p>
            </div>

            <div className="portal-footer">
              <div className="portal-progress-row">
                <div className="portal-progress-label">
                  <span>银河系徽章进度</span>
                  <span className="tabular-count">
                    {galaxyCount} / {galaxyTotal}
                  </span>
                </div>
                <div className="portal-progress-track" aria-hidden="true">
                  <div
                    className="portal-progress-fill portal-progress-fill--galaxy"
                    style={{ inlineSize: `${galaxyRatio}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                className="portal-launch-btn portal-launch-btn--galaxy"
                data-guide-active={homeStep === 'launch-galaxy' ? 'true' : undefined}
                onClick={() => handleLaunchProject('galaxy')}
              >
                <span aria-hidden="true">🌌</span>
                <span>出发去探索银河系</span>
              </button>
            </div>
          </article>
        </section>
      </div>
    </div>
  );
}
