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
import { BrandPlanet, SpaceIcon } from './components/SpaceIcon';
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
  progressText: '太空领航员',
  stepLabelZh: '选一站出发，或跟我一起探索吧！',
  activeTargetId: 'home-welcome',
  action: 'welcome',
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
  const guideActionRef = useRef<Element | null>(null);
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
      setWaitingForRocketSpeech(false);
      if (!options?.preserveAutoPlay) {
        setAutoPlay(false);
      }

      audioService.stopSpeech();
      audioService.playSfx('tap');
      stepStartedAtRef.current = Date.now();
      minStayMsRef.current = 1200;
      setStepEpoch(0);
      guideActionRef.current = null;
      if (nextProject === activeProject) {
        if (options?.target) setPassportTarget(options.target);
        mainRef.current?.scrollTo({ top: 0, behavior: 'instant' });
        focusViewHeading();
        return;
      }

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const doc = document as DocumentWithTransition;
      const showProject = (): void => {
        mainRef.current?.scrollTo({ top: 0, behavior: 'instant' });
        setPassportTarget(options?.target ?? null);
        setActiveProject(nextProject);
      };

      if (typeof doc.startViewTransition === 'function' && !prefersReducedMotion) {
        try {
          const transition = doc.startViewTransition(() => flushSync(showProject));
          transition.finished.then(focusViewHeading, focusViewHeading);
          return;
        } catch {
          // 部分内嵌浏览器只暴露接口，切换失败时直接显示新舱。
        }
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

    guideActionRef.current = mainRef.current?.querySelector('[data-guide-active="true"]') ?? null;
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

  // 仅主动领航时跟随高亮。自由浏览、切舱和关闭护照都保留当前视野。
  useEffect(() => {
    const action = guideActionRef.current;
    if (!stepEpoch || passportOpen) return;
    // 实验由画布负责展示，答题由问答区定位，避免多个滚动请求争抢视野。
    if (action?.closest('.quiz-panel, [data-experiment]')) return;
    const frame = requestAnimationFrame(() => {
      const target = action?.closest('[data-guide-view]') ??
        mainRef.current?.querySelector('[data-guide-active="true"]');
      target?.scrollIntoView({
        block: 'nearest',
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [stepEpoch]);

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
    if (autoPlay && guideInfo.action === 'restart') {
      setAutoPlay(false);
      return;
    }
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
    guideInfo.action,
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
    if (nextMuted) {
      setAutoPlay(false);
      setWaitingForRocketSpeech(false);
    } else {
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
      <header className="cockpit-header">
        <div className="cockpit-header-inner">
          <button
            type="button"
            className="cockpit-brand"
            onClick={() => navigateTo('home')}
            aria-label="返回小小宇航员太空舱首页"
          >
            <BrandPlanet />
            <span>小小宇航员<span className="brand-suffix">太空舱</span></span>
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
                  <SpaceIcon name={item.id} size={20} />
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
              <SpaceIcon name={audioState.muted ? 'muted' : 'sound'} />
              <span className="header-label-full">{audioState.muted ? '已静音' : '语音开'}</span>
              <span className="header-label-compact">{audioState.muted ? '静音' : '语音'}</span>
            </button>

            <button
              type="button"
              className="header-action-btn header-passport-btn"
              onClick={handleOpenPassport}
              aria-label={`打开太空护照，当前已收集 ${totalUnlockedCount} 枚徽章，共 ${totalBadges} 枚`}
            >
              <SpaceIcon name="medal" size={25} />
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
        action={guideInfo.action}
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
