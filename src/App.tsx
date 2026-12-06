import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type {
  GuideStepInfo,
  GuidedExplorerHandle,
  ProjectId,
} from './types/space';
import { audioService, useAudioState } from './services/audioService';
import { useExplorerProgress } from './services/progressService';
import { MissionHome } from './components/MissionHome';
import { SpacePassportDialog } from './components/SpacePassportDialog';
import { SpaceGuideBar } from './components/SpaceGuideBar';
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

const INITIAL_GUIDE_INFO: GuideStepInfo = {
  progressText: '探索基地 · 准备起航',
  stepLabelZh: '先听启航广播，认识今天的两大太空冒险',
  activeTargetId: 'home-welcome',
};

type DocumentWithTransition = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

const SPACE_KEY_CONTROLS =
  'button, input, textarea, select, summary, a[href], [role="button"], [role="tab"], [role="checkbox"], [role="radio"], [role="switch"], [role="menuitem"], [role="option"]';

export function App(): React.JSX.Element {
  const [activeProject, setActiveProject] = useState<ProjectId>('home');
  const [passportOpen, setPassportOpen] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [guideInfo, setGuideInfo] = useState<GuideStepInfo>(INITIAL_GUIDE_INFO);
  const [stepEpoch, setStepEpoch] = useState(0);

  const mainRef = useRef<HTMLElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const guideBarRef = useRef<HTMLElement | null>(null);
  const activeGuideRef = useRef<GuidedExplorerHandle | null>(null);
  const stepStartedAtRef = useRef<number>(Date.now());
  const minStayMsRef = useRef<number>(2800);

  const audioState = useAudioState();
  const progress = useExplorerProgress();

  const solarUnlockedCount = SOLAR_BODIES.filter((body) => Boolean(progress.badges[body.id])).length;
  const galaxyUnlockedCount = GALAXY_LANDMARKS.filter(
    (landmark) => Boolean(progress.badges[landmark.id])
  ).length;
  const totalUnlockedCount = solarUnlockedCount + galaxyUnlockedCount;
  const totalBadges = SOLAR_BODIES.length + GALAXY_LANDMARKS.length;

  const focusViewHeading = useCallback((): void => {
    const mainEl = mainRef.current;
    if (!mainEl) return;
    const heading = mainEl.querySelector<HTMLElement>('h1');
    if (!heading) return;
    if (!heading.hasAttribute('tabindex')) {
      heading.setAttribute('tabindex', '-1');
    }
    heading.focus({ preventScroll: true });
  }, []);

  const navigateTo = useCallback(
    (nextProject: ProjectId, options?: { preserveAutoPlay?: boolean }): void => {
      if (nextProject === activeProject) return;

      if (!options?.preserveAutoPlay) {
        setAutoPlay(false);
      }

      audioService.stopSpeech();
      audioService.playSfx('tap');
      stepStartedAtRef.current = Date.now();
      minStayMsRef.current = 1200;
      setStepEpoch((n) => n + 1);

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const doc = document as DocumentWithTransition;

      if (typeof doc.startViewTransition === 'function' && !prefersReducedMotion) {
        const transition = doc.startViewTransition(() => {
          flushSync(() => {
            window.scrollTo({ top: 0, behavior: 'instant' });
            setActiveProject(nextProject);
          });
        });

        transition.finished
        .then(focusViewHeading, focusViewHeading);
        return;
      }

      window.scrollTo({ top: 0, behavior: 'instant' });
      setActiveProject(nextProject);
      requestAnimationFrame(focusViewHeading);
    },
    [activeProject, focusViewHeading]
  );

  const executeGuidedStep = useCallback((): void => {
    const handle = activeGuideRef.current;
    if (!handle) return;

    stepStartedAtRef.current = Date.now();
    minStayMsRef.current = 2800;
    setStepEpoch((n) => n + 1);

    const status = handle.triggerGuidedStep();
    if (status === 'finished') {
      if (activeProject === 'solar') {
        navigateTo('galaxy', { preserveAutoPlay: true });
        return;
      }
      if (activeProject === 'galaxy') {
        setAutoPlay(false);
        setPassportOpen(true);
      }
    }
  }, [activeProject, navigateTo]);

  // 固定栏在窄屏会换行，按实际高度给引导目标和页面底部留出空间。
  useEffect(() => {
    const header = headerRef.current;
    const guideBar = guideBarRef.current;
    if (!header || !guideBar) return;

    const root = document.documentElement;
    let rafId: number;
    const revealGuideTarget = (): void => {
      const top = Math.ceil(header.getBoundingClientRect().bottom) + 8;
      const bottom = Math.ceil(window.innerHeight - guideBar.getBoundingClientRect().top) + 8;
      root.style.setProperty('--guide-scroll-top', `${top}px`);
      root.style.setProperty('--guide-scroll-bottom', `${bottom}px`);

      if (!passportOpen) {
        const target = mainRef.current?.querySelector('[data-guide-active="true"]');
        target?.scrollIntoView({
          block: 'nearest',
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        });
      }
    };
    const scheduleReveal = (): void => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(revealGuideTarget);
    };

    rafId = requestAnimationFrame(revealGuideTarget);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(scheduleReveal);
    observer?.observe(header);
    observer?.observe(guideBar);
    window.addEventListener('resize', scheduleReveal);
    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('resize', scheduleReveal);
    };
  }, [guideInfo.activeTargetId, activeProject, passportOpen]);

  // 全局 Space 空格键步进领航
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.code !== 'Space' && event.key !== ' ') return;
      if (passportOpen || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

      const target = event.target;
      if (target instanceof Element && target.closest(SPACE_KEY_CONTROLS)) return;
      if (target instanceof HTMLElement && target.isContentEditable) {
        return;
      }

      event.preventDefault();
      if (event.repeat) return;

      executeGuidedStep();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [passportOpen, executeGuidedStep]);

  // 等语音结束再推进，问答模式留在当前题等待作答。
  useEffect(() => {
    if (!autoPlay || passportOpen || audioState.speaking || guideInfo.awaitingAnswer) return;

    const elapsed = Date.now() - stepStartedAtRef.current;
    const waitMs = Math.max(1000, minStayMsRef.current - elapsed);
    const nextTimer = setTimeout(() => {
      if (!audioService.getState().speaking) executeGuidedStep();
    }, waitMs);

    return () => clearTimeout(nextTimer);
  }, [
    autoPlay,
    passportOpen,
    activeProject,
    stepEpoch,
    audioState.speaking,
    guideInfo.awaitingAnswer,
    executeGuidedStep,
  ]);

  // 页面卸载时清理语音并停止自动连读
  useEffect(() => {
    return () => {
      audioService.stopSpeech();
    };
  }, []);

  const handleToggleAutoPlay = (): void => {
    if (autoPlay) {
      setAutoPlay(false);
      audioService.stopSpeech();
      audioService.playSfx('tap');
      return;
    }

    if (audioState.muted) {
      audioService.setMuted(false);
    }
    setAutoPlay(true);
    if (!audioService.getState().speaking) executeGuidedStep();
  };

  const handleToggleMuted = (): void => {
    const nextMuted = !audioState.muted;
    audioService.toggleMuted();
    if (!nextMuted) {
      audioService.playSfx('tap');
    }
  };

  const handleOpenPassport = (): void => {
    setAutoPlay(false);
    audioService.stopSpeech();
    audioService.playSfx('select');
    setPassportOpen(true);
  };

  return (
    <div className="cockpit-shell">
      <header ref={headerRef} className="cockpit-header">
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
              onClick={handleOpenPassport}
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
            onEnterProject={(project) => navigateTo(project, { preserveAutoPlay: true })}
            solarCount={solarUnlockedCount}
            solarTotal={SOLAR_BODIES.length}
            galaxyCount={galaxyUnlockedCount}
            galaxyTotal={GALAXY_LANDMARKS.length}
            guideRef={activeGuideRef}
            onGuideStepChange={setGuideInfo}
          />
        )}

        {activeProject === 'solar' && (
          <SolarExplorer
            onBackHome={() => navigateTo('home')}
            onSwitchToGalaxy={() => navigateTo('galaxy')}
            guideRef={activeGuideRef}
            onGuideStepChange={setGuideInfo}
          />
        )}

        {activeProject === 'galaxy' && (
          <GalaxyExplorer
            onBackHome={() => navigateTo('home')}
            onSwitchToSolar={() => navigateTo('solar')}
            guideRef={activeGuideRef}
            onGuideStepChange={setGuideInfo}
          />
        )}
      </main>

      <SpaceGuideBar
        ref={guideBarRef}
        progressText={guideInfo.progressText}
        stepLabelZh={guideInfo.stepLabelZh}
        autoPlay={autoPlay}
        onNextStep={executeGuidedStep}
        onToggleAutoPlay={handleToggleAutoPlay}
      />

      <SpacePassportDialog
        open={passportOpen}
        onClose={() => setPassportOpen(false)}
        solarBodies={SOLAR_BODIES}
        galaxyLandmarks={GALAXY_LANDMARKS}
      />
    </div>
  );
}
