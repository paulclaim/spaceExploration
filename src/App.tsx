import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type {
  ExplorationTarget,
  GuideStepInfo,
  GuidedExplorerHandle,
  ProjectId,
  SpaceModuleId,
} from './types/space';
import { audioService, useAudioState } from './services/audioService';
import { useExplorerProgress } from './services/progressService';
import { MissionHome } from './components/MissionHome';
import { SpacePassportDialog } from './components/SpacePassportDialog';
import { SpaceGuideBar } from './components/SpaceGuideBar';
import {
  RocketExplorer,
  ROCKET_COMPLETION_SPEECH_SOURCE,
  ROCKET_EQUIPMENTS,
  ROCKET_STAGE_STEPS,
  ROCKET_QUIZZES,
} from './projects/rocket/RocketExplorer';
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
void ROCKET_STAGE_STEPS;
void ROCKET_QUIZZES;
void SOLAR_QUIZZES;
void GALAXY_SCALE_STEPS;
void GALAXY_QUIZZES;

interface NavOption {
  id: ProjectId;
  label: string;
}

const NAV_OPTIONS: NavOption[] = [
  { id: 'home', label: '探索基地' },
  { id: 'rocket', label: '发射火箭' },
  { id: 'solar', label: '太阳系' },
  { id: 'galaxy', label: '银河系' },
];

const PAGE_TITLES: Record<ProjectId, string> = {
  home: '探索基地 · 小小宇航员太空探索舱',
  rocket: '发射大火箭 · 小小宇航员太空探索舱',
  solar: '漫游太阳系 · 小小宇航员太空探索舱',
  galaxy: '穿越银河系 · 小小宇航员太空探索舱',
};

const INITIAL_GUIDE_INFO: GuideStepInfo = {
  progressText: '探索基地 · 准备起航',
  stepLabelZh: '先听启航广播，认识今天的三场太空大冒险',
  activeTargetId: 'home-welcome',
};

type DocumentWithTransition = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

const SPACE_KEY_CONTROLS =
  'button, input, textarea, select, summary, a[href], [role="button"], [role="tab"], [role="checkbox"], [role="radio"], [role="switch"], [role="menuitem"], [role="option"]';

export function App(): React.JSX.Element {
  const [activeProject, setActiveProject] = useState<ProjectId>('home');
  const [passportTarget, setPassportTarget] = useState<ExplorationTarget | null>(null);
  const [passportOpen, setPassportOpen] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [waitingForRocketSpeech, setWaitingForRocketSpeech] = useState(false);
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

  const rocketUnlockedCount = ROCKET_EQUIPMENTS.filter((eq) =>
    Boolean(progress.badges[eq.id])
  ).length;
  const solarUnlockedCount = SOLAR_BODIES.filter((body) =>
    Boolean(progress.badges[body.id])
  ).length;
  const galaxyUnlockedCount = GALAXY_LANDMARKS.filter((landmark) =>
    Boolean(progress.badges[landmark.id])
  ).length;
  const totalUnlockedCount =
    rocketUnlockedCount + solarUnlockedCount + galaxyUnlockedCount;
  const totalBadges =
    ROCKET_EQUIPMENTS.length + SOLAR_BODIES.length + GALAXY_LANDMARKS.length;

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
    (nextProject: ProjectId, options?: {
      preserveAutoPlay?: boolean;
      target?: ExplorationTarget;
    }): void => {
      if (nextProject === activeProject) {
        if (options?.target) setPassportTarget(options.target);
        return;
      }

      setWaitingForRocketSpeech(false);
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
      const showProject = (): void => {
        window.scrollTo({ top: 0, behavior: 'instant' });
        setPassportTarget(options?.target ?? null);
        setActiveProject(nextProject);
      };

      if (typeof doc.startViewTransition === 'function' && !prefersReducedMotion) {
        const transition = doc.startViewTransition(() => {
          flushSync(showProject);
        });

        transition.finished
        .then(focusViewHeading, focusViewHeading);
        return;
      }

      showProject();
      requestAnimationFrame(focusViewHeading);
    },
    [activeProject, focusViewHeading]
  );

  const executeGuidedStep = useCallback((): void => {
    const handle = activeGuideRef.current;
    if (!handle || waitingForRocketSpeech) return;

    stepStartedAtRef.current = Date.now();
    minStayMsRef.current = 2800;
    setStepEpoch((n) => n + 1);

    const status = handle.triggerGuidedStep();
    if (status === 'finished') {
      if (activeProject === 'rocket') {
        setWaitingForRocketSpeech(true);
        return;
      }
      if (activeProject === 'solar') {
        navigateTo('galaxy', { preserveAutoPlay: true });
        return;
      }
      if (activeProject === 'galaxy') {
        setAutoPlay(false);
        setPassportOpen(true);
      }
    }
  }, [activeProject, navigateTo, waitingForRocketSpeech]);

  // 结束播报播放完毕或语音不可用时再切舱，避免导航清理中断播报。
  useEffect(() => {
    if (!waitingForRocketSpeech) return;
    if (audioState.speaking) {
      if (audioState.source !== ROCKET_COMPLETION_SPEECH_SOURCE) {
        setWaitingForRocketSpeech(false);
      }
      return;
    }
    navigateTo('solar', { preserveAutoPlay: true });
  }, [audioState.speaking, audioState.source, navigateTo, waitingForRocketSpeech]);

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
    if (!autoPlay || passportOpen || waitingForRocketSpeech || audioState.speaking || guideInfo.awaitingAnswer) return;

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
    waitingForRocketSpeech,
    audioState.speaking,
    guideInfo.awaitingAnswer,
    executeGuidedStep,
  ]);

  // 同步更新单页应用页面标题
  useEffect(() => {
    document.title = PAGE_TITLES[activeProject];
  }, [activeProject]);

  // 页面卸载时清理语音并停止自动连读
  useEffect(() => {
    return () => {
      audioService.stopSpeech();
    };
  }, []);

  const handleToggleAutoPlay = (): void => {
    if (autoPlay) {
      setAutoPlay(false);
      setWaitingForRocketSpeech(false);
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
    setWaitingForRocketSpeech(false);
    audioService.stopSpeech();
    audioService.playSfx('select');
    setPassportOpen(true);
  };

  const handleJumpFromPassport = useCallback(
    (project: SpaceModuleId, target: ExplorationTarget): void => {
      setPassportOpen(false);
      navigateTo(project, { target });
    },
    [navigateTo]
  );

  useEffect(() => {
    if (passportTarget) {
      audioService.speakZh(`出发吧，去找一找${passportTarget.zh}在哪里！`);
    }
  }, [passportTarget]);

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
            rocketCount={rocketUnlockedCount}
            rocketTotal={ROCKET_EQUIPMENTS.length}
            solarCount={solarUnlockedCount}
            solarTotal={SOLAR_BODIES.length}
            galaxyCount={galaxyUnlockedCount}
            galaxyTotal={GALAXY_LANDMARKS.length}
            totalEnglishReads={progress.totalEnglishReads}
            guideRef={activeGuideRef}
            onGuideStepChange={setGuideInfo}
          />
        )}

        {activeProject === 'rocket' && (
          <RocketExplorer
            passportTarget={passportTarget}
            onBackHome={() => navigateTo('home')}
            onSwitchToSolar={() => navigateTo('solar')}
            guideRef={activeGuideRef}
            onGuideStepChange={setGuideInfo}
          />
        )}

        {activeProject === 'solar' && (
          <SolarExplorer
            passportTarget={passportTarget}
            onBackHome={() => navigateTo('home')}
            onSwitchToGalaxy={() => navigateTo('galaxy')}
            guideRef={activeGuideRef}
            onGuideStepChange={setGuideInfo}
          />
        )}

        {activeProject === 'galaxy' && (
          <GalaxyExplorer
            passportTarget={passportTarget}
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
        stepLabelZh={waitingForRocketSpeech ? '正在播放火箭舱结束播报' : guideInfo.stepLabelZh}
        autoPlay={autoPlay}
        nextStepDisabled={waitingForRocketSpeech}
        onNextStep={executeGuidedStep}
        onToggleAutoPlay={handleToggleAutoPlay}
      />

      <SpacePassportDialog
        open={passportOpen}
        onClose={() => setPassportOpen(false)}
        rocketEquipments={ROCKET_EQUIPMENTS}
        solarBodies={SOLAR_BODIES}
        galaxyLandmarks={GALAXY_LANDMARKS}
        onJumpToProject={handleJumpFromPassport}
      />
    </div>
  );
}
