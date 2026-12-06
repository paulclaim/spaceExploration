import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ProjectId } from './types/space';
import { audioService, useAudioState } from './services/audioService';
import { useExplorerProgress } from './services/progressService';
import { MissionHome } from './components/MissionHome';
import { SpacePassportDialog } from './components/SpacePassportDialog';
import {
  SolarExplorer,
  SOLAR_BODIES,
  SOLAR_QUIZZES,
} from './projects/solar/SolarExplorer';
import {
  GalaxyExplorer,
  GALAXY_LANDMARKS,
  GALAXY_SCALE_STEPS,
  GALAXY_QUIZZES,
} from './projects/galaxy/GalaxyExplorer';

// 保留导入用于总装契约与数据模块一致性校验
void SOLAR_QUIZZES;
void GALAXY_SCALE_STEPS;
void GALAXY_QUIZZES;

interface NavOption {
  id: ProjectId;
  label: string;
}

const NAV_OPTIONS: NavOption[] = [
  { id: 'home', label: '探索基地' },
  { id: 'solar', label: '漫游太阳系' },
  { id: 'galaxy', label: '穿越银河系' },
];

type DocumentWithTransition = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

export function App(): React.JSX.Element {
  const [activeProject, setActiveProject] = useState<ProjectId>('home');
  const [passportOpen, setPassportOpen] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);

  const audioState = useAudioState();
  const progress = useExplorerProgress();

  const solarUnlockedCount = SOLAR_BODIES.filter((body) => Boolean(progress.badges[body.id])).length;
  const galaxyUnlockedCount = GALAXY_LANDMARKS.filter(
    (landmark) => Boolean(progress.badges[landmark.id])
  ).length;
  const totalUnlockedCount = solarUnlockedCount + galaxyUnlockedCount;
  const totalBadges = SOLAR_BODIES.length + GALAXY_LANDMARKS.length;

  const focusViewHeading = (): void => {
    const mainEl = mainRef.current;
    if (!mainEl) return;
    const heading = mainEl.querySelector<HTMLElement>('h1');
    if (!heading) return;
    if (!heading.hasAttribute('tabindex')) {
      heading.setAttribute('tabindex', '-1');
    }
    heading.focus({ preventScroll: true });
  };

  const navigateTo = (nextProject: ProjectId): void => {
    if (nextProject === activeProject) return;

    audioService.stopSpeech();
    audioService.playSfx('tap');

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const doc = document as DocumentWithTransition;

    if (typeof doc.startViewTransition === 'function' && !prefersReducedMotion) {
      const transition = doc.startViewTransition(() => {
        flushSync(() => {
          setActiveProject(nextProject);
        });
      });

      transition.finished
        .then(() => {
          focusViewHeading();
          window.scrollTo({ top: 0 });
        })
        .catch(() => {
          focusViewHeading();
        });
      return;
    }

    setActiveProject(nextProject);
    requestAnimationFrame(() => {
      focusViewHeading();
      window.scrollTo({ top: 0 });
    });
  };

  const handleToggleMuted = (): void => {
    const nextMuted = !audioState.muted;
    audioService.toggleMuted();
    if (!nextMuted) {
      audioService.playSfx('tap');
    }
  };

  return (
    <div className="cockpit-shell">
      <header className="cockpit-header">
        <div className="cockpit-header-inner">
          <button
            type="button"
            className="cockpit-brand"
            onClick={() => navigateTo('home')}
            aria-label="返回小小宇航员太空舱首页"
          >
            <span className="cockpit-brand-emblem" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="6" fill="currentColor" />
                <ellipse
                  cx="12"
                  cy="12"
                  rx="11"
                  ry="4.2"
                  transform="rotate(-24 12 12)"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
            </span>
            <span>小小宇航员太空舱</span>
          </button>

          <nav className="nav-segmented" aria-label="太空探索导航">
            {NAV_OPTIONS.map((item) => {
              const isActive = activeProject === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="nav-segment-btn"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => navigateTo(item.id)}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className={`header-action-btn ${audioState.muted ? 'header-action-btn--muted' : ''}`}
              onClick={handleToggleMuted}
              aria-pressed={audioState.muted}
              aria-label={audioState.muted ? '声音已关闭，点击开启语音和音效' : '声音已开启，点击静音'}
            >
              <span aria-hidden="true">{audioState.muted ? '🔇' : '🔊'}</span>
              <span className="header-label-full">{audioState.muted ? '已静音' : '语音开'}</span>
              <span className="header-label-compact">{audioState.muted ? '静音' : '语音'}</span>
            </button>

            <button
              type="button"
              className="header-action-btn header-passport-btn"
              onClick={() => {
                audioService.playSfx('select');
                setPassportOpen(true);
              }}
              aria-label={`打开太空护照，当前已收集 ${totalUnlockedCount} 枚徽章，共 ${totalBadges} 枚`}
            >
              <span aria-hidden="true">🏅</span>
              <span className="header-label-full">
                太空徽章{' '}
                <span className="tabular-count">
                  {totalUnlockedCount}/{totalBadges}
                </span>
              </span>
              <span className="header-label-compact tabular-count">
                徽章 {totalUnlockedCount}/{totalBadges}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main ref={mainRef} className="cockpit-main">
        {activeProject === 'home' && (
          <MissionHome
            onEnterProject={(project) => navigateTo(project)}
            solarCount={solarUnlockedCount}
            solarTotal={SOLAR_BODIES.length}
            galaxyCount={galaxyUnlockedCount}
            galaxyTotal={GALAXY_LANDMARKS.length}
          />
        )}

        {activeProject === 'solar' && (
          <SolarExplorer
            onBackHome={() => navigateTo('home')}
            onSwitchToGalaxy={() => navigateTo('galaxy')}
          />
        )}

        {activeProject === 'galaxy' && (
          <GalaxyExplorer
            onBackHome={() => navigateTo('home')}
            onSwitchToSolar={() => navigateTo('solar')}
          />
        )}
      </main>

      <SpacePassportDialog
        open={passportOpen}
        onClose={() => setPassportOpen(false)}
        solarBodies={SOLAR_BODIES}
        galaxyLandmarks={GALAXY_LANDMARKS}
      />
    </div>
  );
}
