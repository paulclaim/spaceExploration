import { useCallback, useEffect, useImperativeHandle, useState } from 'react';
import type {
  GuideStepInfo,
  GuidedExplorerHandle,
  ProjectId,
} from '../types/space';
import { audioService } from '../services/audioService';

export interface MissionHomeProps {
  onEnterProject: (project: Exclude<ProjectId, 'home'>) => void;
  solarCount: number;
  solarTotal: number;
  galaxyCount: number;
  galaxyTotal: number;
  guideRef?: React.Ref<GuidedExplorerHandle>;
  onGuideStepChange?: (info: GuideStepInfo) => void;
}

type HomeGuideStep = 'welcome' | 'launch-solar' | 'launch-galaxy';

export function MissionHome({
  onEnterProject,
  solarCount,
  solarTotal,
  galaxyCount,
  galaxyTotal,
  guideRef,
  onGuideStepChange,
}: MissionHomeProps): React.JSX.Element {
  const [homeStep, setHomeStep] = useState<HomeGuideStep>('welcome');

  const recommendedProject = solarCount >= solarTotal ? 'galaxy' : 'solar';

  useEffect(() => {
    if (!onGuideStepChange) return;

    if (homeStep === 'welcome') {
      onGuideStepChange({
        progressText: '探索基地 · 准备起航',
        stepLabelZh: '先听启航广播，认识今天的两大太空冒险',
        activeTargetId: 'home-welcome',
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

  const solarRatio = solarTotal > 0 ? Math.min(100, Math.round((solarCount / solarTotal) * 100)) : 0;
  const galaxyRatio =
    galaxyTotal > 0 ? Math.min(100, Math.round((galaxyCount / galaxyTotal) * 100)) : 0;

  const handleSpeakWelcome = useCallback((): void => {
    audioService.playSfx('sparkle');
    audioService.speakZh(
      '欢迎来到小小宇航员太空探索舱！快选一扇舱门出发，认识太阳系行星和闪亮银河系吧！'
    );
    setHomeStep(recommendedProject === 'galaxy' ? 'launch-galaxy' : 'launch-solar');
  }, [recommendedProject]);

  const handleLaunchProject = useCallback(
    (project: Exclude<ProjectId, 'home'>): void => {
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
            点一点星星和银河，听故事学英语，收集二十枚闪亮太空徽章。
          </p>
          <button
            type="button"
            className="mission-hero-voice-btn"
            data-guide-active={homeStep === 'welcome' ? 'true' : undefined}
            onClick={handleSpeakWelcome}
          >
            <span aria-hidden="true">🔊</span>
            <span>听启航广播</span>
          </button>
        </section>

        <section className="mission-portals" aria-label="选择太空探索舱门">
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
