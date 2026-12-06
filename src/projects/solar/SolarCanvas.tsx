import React, { useEffect, useRef, useState, useCallback } from 'react';
import type { SolarBody } from '../../types/space';

export type OrbitSpeedMode = 'slow' | 'normal' | 'rocket';

export interface SolarCanvasProps {
  bodies: SolarBody[];
  selectedId: string;
  focusNonce: number;
  onSelectBody: (id: string) => void;
  activeExperimentId: string | null;
  experimentNonce: number;
  quizFeedback?: { targetId: string; correct: boolean; nonce: number } | null;
  isQuizMode?: boolean;
}

interface WorldPos {
  x: number;
  y: number;
}

interface StarDot {
  xRatio: number;
  yRatio: number;
  size: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  color: string;
}

interface AsteroidRock {
  angle: number;
  radiusRatio: number;
  size: number;
  speedFactor: number;
  shade: string;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: 'circle' | 'star' | 'heart';
}

const INITIAL_ANGLES: Record<string, number> = {
  sun: 0,
  mercury: 0.9,
  venus: 2.3,
  earth: 3.75,
  moon: 0.7,
  mars: 5.15,
  jupiter: 0.55,
  saturn: 2.65,
  uranus: 4.5,
  neptune: 1.75,
  pluto: 3.25,
  comet: 5.65,
};

const SPEED_MULTIPLIERS: Record<OrbitSpeedMode, number> = {
  slow: 0.22,
  normal: 0.65,
  rocket: 2.1,
};

function getFocusZoomForBody(body: SolarBody): number {
  if (body.id === 'sun') return 1.85;
  if (body.id === 'moon') return 2.9;
  if (body.id === 'mercury' || body.id === 'pluto' || body.id === 'comet') return 2.65;
  if (body.id === 'jupiter' || body.id === 'saturn') return 1.95;
  return 2.35;
}

function createStarfield(count: number): StarDot[] {
  const palette = ['#FFFFFF', '#DBEAFE', '#FEF3C7', '#E0F2FE', '#FDE68A'];
  const stars: StarDot[] = [];
  for (let i = 0; i < count; i++) {
    const seed1 = Math.sin(i * 12.9898) * 43758.5453;
    const seed2 = Math.sin(i * 78.233 + 1.5) * 24634.6345;
    const rx = seed1 - Math.floor(seed1);
    const ry = seed2 - Math.floor(seed2);
    stars.push({
      xRatio: rx,
      yRatio: ry,
      size: (i % 7 === 0 ? 2.1 : i % 3 === 0 ? 1.4 : 0.9),
      baseAlpha: 0.35 + (i % 5) * 0.13,
      twinkleSpeed: 0.8 + (i % 6) * 0.45,
      phase: i * 0.9,
      color: palette[i % palette.length],
    });
  }
  return stars;
}

function createAsteroids(count: number): AsteroidRock[] {
  const shades = ['#9CA3AF', '#D6D3D1', '#78716C', '#A8A29E'];
  const list: AsteroidRock[] = [];
  for (let i = 0; i < count; i++) {
    const frac = (Math.sin(i * 91.7) * 10000) % 1;
    const jitter = Math.abs(frac);
    list.push({
      angle: (i / count) * Math.PI * 2 + jitter * 0.25,
      radiusRatio: 0.475 + (jitter * 0.045),
      size: 1.1 + (i % 3) * 0.75,
      speedFactor: 0.42 + (i % 4) * 0.04,
      shade: shades[i % shades.length],
    });
  }
  return list;
}

function drawHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size * 0.65, -size * 0.25, -size * 0.55, -size * 0.75, 0, -size * 0.32);
  ctx.bezierCurveTo(size * 0.55, -size * 0.75, size * 0.65, -size * 0.25, 0, size * 0.35);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  color: string,
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : outerR * 0.36;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function SolarCanvas({
  bodies,
  selectedId,
  focusNonce,
  onSelectBody,
  activeExperimentId,
  experimentNonce,
  quizFeedback,
  isQuizMode = false,
}: SolarCanvasProps): React.JSX.Element {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [isPaused, setIsPaused] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const [speedMode, setSpeedMode] = useState<OrbitSpeedMode>('normal');
  const [isFollowing, setIsFollowing] = useState<boolean>(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [visibleExperimentHint, setVisibleExperimentHint] = useState<string | null>(null);

  const simTimeRef = useRef<number>(0);
  const anglesRef = useRef<Record<string, number>>({ ...INITIAL_ANGLES });
  const cameraRef = useRef({ x: 0, y: 0, zoom: 1 });
  const manualZoomRef = useRef<number>(1);
  const isFollowingRef = useRef<boolean>(false);
  const selectedIdRef = useRef<string>(selectedId);
  const hoveredIdRef = useRef<string | null>(null);
  const isPausedRef = useRef<boolean>(isPaused);
  const speedModeRef = useRef<OrbitSpeedMode>(speedMode);
  const bodiesRef = useRef<SolarBody[]>(bodies);

  const experimentStateRef = useRef<{
    id: string | null;
    elapsed: number;
    active: boolean;
  }>({ id: null, elapsed: 0, active: false });

  const particlesRef = useRef<BurstParticle[]>([]);
  const lastScreenPosRef = useRef<Record<string, { sx: number; sy: number; r: number }>>({});
  const sizeRef = useRef<{ width: number; height: number }>({ width: 760, height: 520 });

  const starsRef = useRef<StarDot[]>(createStarfield(165));
  const asteroidsRef = useRef<AsteroidRock[]>(createAsteroids(96));

  const dragRef = useRef<{
    dragging: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: number;
  }>({
    dragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: 0,
  });

  bodiesRef.current = bodies;
  selectedIdRef.current = selectedId;
  isPausedRef.current = isPaused;
  speedModeRef.current = speedMode;
  hoveredIdRef.current = hoveredId;

  const computeWorldPositions = useCallback((baseRadius: number): Record<string, WorldPos> => {
    const pos: Record<string, WorldPos> = {};
    const angles = anglesRef.current;

    for (const body of bodiesRef.current) {
      if (body.id === 'sun') {
        pos.sun = { x: 0, y: 0 };
      } else if (body.id === 'moon') {
        continue;
      } else if (body.id === 'comet') {
        const a = angles.comet ?? 0;
        const semiMajor = baseRadius * 0.94;
        const semiMinor = baseRadius * 0.48;
        const tilt = -0.35;
        const rawX = Math.cos(a) * semiMajor - semiMajor * 0.34;
        const rawY = Math.sin(a) * semiMinor;
        pos.comet = {
          x: rawX * Math.cos(tilt) - rawY * Math.sin(tilt),
          y: rawX * Math.sin(tilt) + rawY * Math.cos(tilt),
        };
      } else {
        const r = body.orbitRadiusRatio * baseRadius;
        const a = angles[body.id] ?? 0;
        pos[body.id] = {
          x: Math.cos(a) * r,
          y: Math.sin(a) * r,
        };
      }
    }

    const earthPos = pos.earth ?? { x: baseRadius * 0.31, y: 0 };
    const moonAngle = angles.moon ?? 0.7;
    const moonOrbitR = Math.max(30, baseRadius * 0.095);
    pos.moon = {
      x: earthPos.x + Math.cos(moonAngle) * moonOrbitR,
      y: earthPos.y + Math.sin(moonAngle) * moonOrbitR,
    };

    return pos;
  }, []);

  const spawnCelebrationParticles = useCallback((targetId: string, correct: boolean) => {
    const baseRadius = Math.min(sizeRef.current.width, sizeRef.current.height) * 0.44;
    const worldMap = computeWorldPositions(baseRadius);
    const center = worldMap[targetId] ?? { x: 0, y: 0 };
    const colors = correct
      ? ['#FFB703', '#38BDF8', '#34D399', '#FDE047', '#F472B6']
      : ['#FB7185', '#FBBF24'];
    const count = correct ? 34 : 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const spd = correct ? 36 + Math.random() * 88 : 22 + Math.random() * 35;
      particlesRef.current.push({
        x: center.x,
        y: center.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: correct ? 1.15 + Math.random() * 0.65 : 0.75,
        size: correct ? 4.5 + Math.random() * 4 : 3.5,
        color: colors[i % colors.length],
        shape: correct ? (i % 3 === 0 ? 'circle' : 'star') : 'circle',
      });
    }
  }, [computeWorldPositions]);

  // 响应外部点击选星或导览飞船触发镜头跟踪，并清理旧实验提示
  useEffect(() => {
    setVisibleExperimentHint(null);
    experimentStateRef.current.active = false;
  }, [selectedId]);

  useEffect(() => {
    if (focusNonce > 0) {
      isFollowingRef.current = true;
      setIsFollowing(true);
    }
  }, [selectedId, focusNonce]);

  // 响应动手小实验触发
  useEffect(() => {
    if (!activeExperimentId || experimentNonce === 0) return;
    experimentStateRef.current = {
      id: activeExperimentId,
      elapsed: 0,
      active: true,
    };

    const matchedBody = bodiesRef.current.find((b) => b.experiment.id === activeExperimentId);
    setVisibleExperimentHint(matchedBody?.experiment.activeHint ?? null);
    const hideTimer = window.setTimeout(() => {
      setVisibleExperimentHint(null);
    }, 5500);

    const baseRadius = Math.min(sizeRef.current.width, sizeRef.current.height) * 0.44;
    const worldMap = computeWorldPositions(baseRadius);

    if (activeExperimentId === 'solar-flare') {
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2 + Math.random() * 0.2;
        const spd = 48 + Math.random() * 75;
        particlesRef.current.push({
          x: Math.cos(a) * 18,
          y: Math.sin(a) * 18,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 1.4 + Math.random() * 0.6,
          size: 3 + Math.random() * 3.5,
          color: i % 2 === 0 ? '#FDE047' : '#FB8500',
          shape: i % 4 === 0 ? 'star' : 'circle',
        });
      }
    } else if (activeExperimentId === 'pluto-heart') {
      const pPos = worldMap.pluto ?? { x: 0, y: 0 };
      for (let i = 0; i < 12; i++) {
        particlesRef.current.push({
          x: pPos.x + (Math.random() - 0.5) * 10,
          y: pPos.y - 4,
          vx: (Math.random() - 0.5) * 24,
          vy: -20 - Math.random() * 28,
          life: 0,
          maxLife: 1.6 + Math.random() * 0.5,
          size: 6 + Math.random() * 3,
          color: i % 2 === 0 ? '#FB7185' : '#FDE2E4',
          shape: 'heart',
        });
      }
    } else if (activeExperimentId === 'uranus-roll') {
      const uPos = worldMap.uranus ?? { x: 0, y: 0 };
      for (let i = 0; i < 22; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 22 + Math.random() * 44;
        particlesRef.current.push({
          x: uPos.x,
          y: uPos.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 1.4 + Math.random() * 0.5,
          size: 4 + Math.random() * 3,
          color: i % 2 === 0 ? '#CFFAFE' : '#67E8F9',
          shape: 'star',
        });
      }
    } else if (activeExperimentId === 'comet-tail-boost') {
      const cPos = worldMap.comet ?? { x: 0, y: 0 };
      const awayAngle = Math.atan2(cPos.y, cPos.x);
      for (let i = 0; i < 32; i++) {
        const spread = awayAngle + (Math.random() - 0.5) * 0.45;
        const spd = 65 + Math.random() * 90;
        particlesRef.current.push({
          x: cPos.x,
          y: cPos.y,
          vx: Math.cos(spread) * spd,
          vy: Math.sin(spread) * spd,
          life: 0,
          maxLife: 1.25 + Math.random() * 0.5,
          size: 2.5 + Math.random() * 3,
          color: i % 3 === 0 ? '#FDE68A' : '#93C5FD',
          shape: 'circle',
        });
      }
    }

    return () => {
      window.clearTimeout(hideTimer);
    };
  }, [activeExperimentId, experimentNonce, computeWorldPositions]);

  // 响应问答祝贺特效
  useEffect(() => {
    if (!quizFeedback || quizFeedback.nonce === 0) return;
    spawnCelebrationParticles(quizFeedback.targetId, quizFeedback.correct);
  }, [quizFeedback, spawnCelebrationParticles]);

  const handleOverviewReset = useCallback(() => {
    isFollowingRef.current = false;
    setIsFollowing(false);
    manualZoomRef.current = 1;
  }, []);

  const handleZoomStep = useCallback((delta: number) => {
    isFollowingRef.current = false;
    setIsFollowing(false);
    const next = Math.min(3.8, Math.max(0.7, cameraRef.current.zoom + delta));
    manualZoomRef.current = next;
  }, []);

  // 主渲染循环 + DPR 自适应尺寸监听
  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const updateCanvasSize = () => {
      const rect = wrapper.getBoundingClientRect();
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(320, Math.floor(rect.height));
      sizeRef.current = { width: w, height: h };
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };

    updateCanvasSize();
    const ro = new ResizeObserver(updateCanvasSize);
    ro.observe(wrapper);

    let rafId = 0;
    let prevTime = performance.now();

    const drawSolarSystem = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(drawSolarSystem);
        return;
      }

      const { width, height } = sizeRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const baseRadius = Math.min(width, height) * 0.44;
      const scaleFactor = Math.max(0.68, baseRadius / 260);

      // 1. 物理与公转模拟推进
      if (!isPausedRef.current) {
        const mult = SPEED_MULTIPLIERS[speedModeRef.current];
        simTimeRef.current += dt;
        for (const body of bodiesRef.current) {
          if (body.orbitSpeed > 0) {
            anglesRef.current[body.id] =
              (anglesRef.current[body.id] ?? 0) + body.orbitSpeed * mult * dt * 0.45;
          }
        }
      }

      if (experimentStateRef.current.active) {
        experimentStateRef.current.elapsed += dt;
        if (experimentStateRef.current.elapsed > 5.5) {
          experimentStateRef.current.active = false;
        }
      }

      const worldPos = computeWorldPositions(baseRadius);

      // 2. 更新镜头位置（跟踪选中星球或回归预设缩放）
      const cam = cameraRef.current;
      const lerpFactor = 1 - Math.exp(-6.5 * dt);

      if (isFollowingRef.current) {
        const targetBody =
          bodiesRef.current.find((b) => b.id === selectedIdRef.current) ?? bodiesRef.current[0];
        const targetPos = worldPos[targetBody.id] ?? { x: 0, y: 0 };
        const desiredZoom = getFocusZoomForBody(targetBody);
        cam.x += (targetPos.x - cam.x) * lerpFactor;
        cam.y += (targetPos.y - cam.y) * lerpFactor;
        cam.zoom += (desiredZoom - cam.zoom) * lerpFactor;
        manualZoomRef.current = cam.zoom;
      } else if (!dragRef.current.dragging) {
        cam.zoom += (manualZoomRef.current - cam.zoom) * lerpFactor;
        if (Math.abs(manualZoomRef.current - 1) < 0.05) {
          cam.x += (0 - cam.x) * lerpFactor;
          cam.y += (0 - cam.y) * lerpFactor;
        }
      }

      // 3. 更新粒子系统
      if (particlesRef.current.length > 0) {
        const nextParticles: BurstParticle[] = [];
        for (const p of particlesRef.current) {
          p.life += dt;
          if (p.life < p.maxLife) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.985;
            p.vy *= 0.985;
            nextParticles.push(p);
          }
        }
        particlesRef.current = nextParticles;
      }

      // 4. 清屏与深空星野背景
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        20,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78
      );
      bgGrad.addColorStop(0, '#0F1B3D');
      bgGrad.addColorStop(0.55, '#081026');
      bgGrad.addColorStop(1, '#040814');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 淡雅银河星云带光晕
      ctx.save();
      const nebulaGrad = ctx.createLinearGradient(0, height * 0.1, width, height * 0.9);
      nebulaGrad.addColorStop(0, 'rgba(56, 189, 248, 0.03)');
      nebulaGrad.addColorStop(0.5, 'rgba(139, 92, 246, 0.06)');
      nebulaGrad.addColorStop(1, 'rgba(52, 211, 153, 0.02)');
      ctx.fillStyle = nebulaGrad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      // 绘制深空闪烁恒星（轻微视差跟随镜头）
      const tAnim = simTimeRef.current;
      for (const star of starsRef.current) {
        const sx =
          ((star.xRatio * width - cam.x * 0.06) % width + width) % width;
        const sy =
          ((star.yRatio * height - cam.y * 0.06) % height + height) % height;
        const twinkle =
          star.baseAlpha + Math.sin(tAnim * star.twinkleSpeed + star.phase) * 0.22;
        ctx.globalAlpha = Math.max(0.15, Math.min(0.95, twinkle));
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const worldToScreen = (wx: number, wy: number) => ({
        sx: width * 0.5 + (wx - cam.x) * cam.zoom,
        sy: height * 0.5 + (wy - cam.y) * cam.zoom,
      });

      // 5. 绘制太阳系公转轨道线（含哈雷彗星倾斜椭圆轨道与月球绕地球轨道）
      ctx.save();
      for (const body of bodiesRef.current) {
        if (body.id === 'sun' || body.id === 'moon') continue;
        const isSelected = body.id === selectedIdRef.current;

        if (body.id === 'comet') {
          const semiMajor = baseRadius * 0.94 * cam.zoom;
          const semiMinor = baseRadius * 0.48 * cam.zoom;
          const tilt = -0.35;
          const worldCenter = {
            x: -baseRadius * 0.94 * 0.34 * Math.cos(tilt),
            y: -baseRadius * 0.94 * 0.34 * Math.sin(tilt),
          };
          const scrCenter = worldToScreen(worldCenter.x, worldCenter.y);
          ctx.beginPath();
          ctx.ellipse(
            scrCenter.sx,
            scrCenter.sy,
            semiMajor,
            semiMinor,
            tilt,
            0,
            Math.PI * 2
          );
          ctx.setLineDash([4, 6]);
          ctx.strokeStyle = isSelected
            ? 'rgba(96, 165, 250, 0.55)'
            : 'rgba(148, 179, 255, 0.16)';
          ctx.lineWidth = isSelected ? 1.6 : 1;
          ctx.stroke();
          ctx.setLineDash([]);
          continue;
        }

        const sunScr = worldToScreen(0, 0);
        const orbitR = body.orbitRadiusRatio * baseRadius * cam.zoom;
        ctx.beginPath();
        ctx.arc(sunScr.sx, sunScr.sy, orbitR, 0, Math.PI * 2);
        ctx.strokeStyle = isSelected
          ? 'rgba(255, 183, 3, 0.45)'
          : 'rgba(148, 179, 255, 0.16)';
        ctx.lineWidth = isSelected ? 1.8 : 1;
        ctx.stroke();
      }

      // 月球绕地球局部小轨道
      const earthPos = worldPos.earth ?? { x: 0, y: 0 };
      const earthScr = worldToScreen(earthPos.x, earthPos.y);
      const moonOrbitScrR = Math.max(30, baseRadius * 0.095) * cam.zoom;
      ctx.beginPath();
      ctx.arc(earthScr.sx, earthScr.sy, moonOrbitScrR, 0, Math.PI * 2);
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle =
        selectedIdRef.current === 'moon'
          ? 'rgba(226, 232, 240, 0.65)'
          : 'rgba(226, 232, 240, 0.22)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 6. 小行星带碎石环（火星与木星之间）
      const sunScrForBand = worldToScreen(0, 0);
      ctx.save();
      for (const rock of asteroidsRef.current) {
        const a = rock.angle + tAnim * rock.speedFactor * 0.08;
        const r = rock.radiusRatio * baseRadius * cam.zoom;
        const rx = sunScrForBand.sx + Math.cos(a) * r;
        const ry = sunScrForBand.sy + Math.sin(a) * r;
        ctx.fillStyle = rock.shade;
        ctx.globalAlpha = 0.62;
        ctx.beginPath();
        ctx.arc(rx, ry, rock.size * Math.min(1.4, cam.zoom * 0.85), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 7. 绘制所有 12 个天体及其独特视觉与动手小实验特效
      const expState = experimentStateRef.current;
      const newScreenPos: Record<string, { sx: number; sy: number; r: number }> = {};

      for (const body of bodiesRef.current) {
        const wp = worldPos[body.id] ?? { x: 0, y: 0 };
        const { sx, sy } = worldToScreen(wp.x, wp.y);
        const r = Math.max(5.5, body.radiusPx * scaleFactor * cam.zoom);
        newScreenPos[body.id] = { sx, sy, r };

        const isSelected = body.id === selectedIdRef.current;
        const isHovered = body.id === hoveredIdRef.current;
        const isExpActive =
          expState.active && expState.id === body.experiment.id;

        ctx.save();

        if (body.id === 'sun') {
          // 太阳呼吸日冕 + 耀斑弧线
          const pulse = 1 + Math.sin(tAnim * 2.2) * 0.055;
          const coronaR = r * (isExpActive ? 2.45 : 1.95) * pulse;
          const corona = ctx.createRadialGradient(sx, sy, r * 0.35, sx, sy, coronaR);
          corona.addColorStop(0, 'rgba(255, 250, 210, 0.98)');
          corona.addColorStop(0.45, 'rgba(255, 183, 3, 0.72)');
          corona.addColorStop(0.75, 'rgba(251, 133, 0, 0.28)');
          corona.addColorStop(1, 'rgba(251, 133, 0, 0)');
          ctx.fillStyle = corona;
          ctx.beginPath();
          ctx.arc(sx, sy, coronaR, 0, Math.PI * 2);
          ctx.fill();

          // 太阳耀斑日珥弧
          for (let f = 0; f < 6; f++) {
            const fa = (f * Math.PI) / 3 + tAnim * 0.4;
            const flareH = r * (0.28 + Math.sin(tAnim * 3 + f) * 0.1 + (isExpActive ? 0.25 : 0));
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
            ctx.lineWidth = Math.max(1.5, r * 0.09);
            ctx.arc(
              sx + Math.cos(fa) * (r * 0.88),
              sy + Math.sin(fa) * (r * 0.88),
              flareH,
              fa - 0.8,
              fa + 0.8
            );
            ctx.stroke();
          }

          const coreGrad = ctx.createRadialGradient(
            sx - r * 0.2,
            sy - r * 0.2,
            r * 0.1,
            sx,
            sy,
            r
          );
          coreGrad.addColorStop(0, '#FFFBEB');
          coreGrad.addColorStop(0.55, '#FFB703');
          coreGrad.addColorStop(1, '#F97316');
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        } else if (body.id === 'mercury') {
          const g = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
          g.addColorStop(0, '#E7E5E4');
          g.addColorStop(0.6, '#A8A29E');
          g.addColorStop(1, '#57534E');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();

          // 环形山坑洞
          const craters = [
            { dx: -0.35, dy: -0.2, cr: 0.24 },
            { dx: 0.3, dy: 0.25, cr: 0.2 },
            { dx: 0.1, dy: -0.4, cr: 0.15 },
            { dx: -0.2, dy: 0.42, cr: 0.14 },
          ];
          for (const c of craters) {
            ctx.fillStyle = 'rgba(68, 64, 60, 0.55)';
            ctx.beginPath();
            ctx.arc(sx + c.dx * r, sy + c.dy * r, Math.max(1.2, c.cr * r), 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(245, 245, 244, 0.45)';
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }

          if (isExpActive) {
            const waveP = (expState.elapsed * 1.4) % 1;
            ctx.beginPath();
            ctx.arc(sx + r * 0.2, sy - r * 0.2, r * (0.4 + waveP * 2.2), 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(214, 211, 209, ${1 - waveP})`;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        } else if (body.id === 'venus') {
          const halo = ctx.createRadialGradient(sx, sy, r * 0.7, sx, sy, r * (isExpActive ? 2.2 : 1.45));
          halo.addColorStop(0, 'rgba(253, 230, 138, 0.45)');
          halo.addColorStop(1, 'rgba(253, 230, 138, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(sx, sy, r * (isExpActive ? 2.2 : 1.45), 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.clip();
          const vg = ctx.createLinearGradient(sx - r, sy - r, sx + r, sy + r);
          vg.addColorStop(0, '#FEF08A');
          vg.addColorStop(0.5, '#F59E0B');
          vg.addColorStop(1, '#B45309');
          ctx.fillStyle = vg;
          ctx.fillRect(sx - r, sy - r, r * 2, r * 2);

          // 金色浓密云带
          ctx.strokeStyle = 'rgba(254, 243, 199, 0.52)';
          ctx.lineWidth = Math.max(1.6, r * 0.22);
          for (let b = -2; b <= 2; b++) {
            const by = sy + b * r * 0.34;
            ctx.beginPath();
            ctx.moveTo(sx - r * 1.1, by);
            ctx.bezierCurveTo(
              sx - r * 0.3,
              by - r * 0.16,
              sx + r * 0.3,
              by + r * 0.16,
              sx + r * 1.1,
              by
            );
            ctx.stroke();
          }
          ctx.restore();

          if (isExpActive) {
            drawStarShape(ctx, sx, sy, r * 1.75, 'rgba(254, 240, 138, 0.82)', 0.75);
          }
        } else if (body.id === 'earth') {
          // 地球浅蓝大气辉光
          const atmo = ctx.createRadialGradient(sx, sy, r * 0.85, sx, sy, r * 1.4);
          atmo.addColorStop(0, 'rgba(56, 189, 248, 0.4)');
          atmo.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = atmo;
          ctx.beginPath();
          ctx.arc(sx, sy, r * 1.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.clip();

          // 海洋底色
          const seaGrad = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
          seaGrad.addColorStop(0, '#38BDF8');
          seaGrad.addColorStop(0.7, '#0284C7');
          seaGrad.addColorStop(1, '#1E3A8A');
          ctx.fillStyle = seaGrad;
          ctx.fillRect(sx - r, sy - r, r * 2, r * 2);

          // 绿色陆地（随时间缓慢自转滚动）
          const spinOffset = ((tAnim * 0.25) % 2) - 1;
          const landX = sx + spinOffset * r * 0.8;
          ctx.fillStyle = '#34D399';
          ctx.beginPath();
          ctx.ellipse(landX - r * 0.28, sy - r * 0.18, r * 0.38, r * 0.28, 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(landX + r * 0.38, sy + r * 0.25, r * 0.28, r * 0.36, -0.4, 0, Math.PI * 2);
          ctx.fill();

          // 旋转白色云团
          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          const cloudShift = ((tAnim * 0.42) % 2) - 1;
          ctx.beginPath();
          ctx.ellipse(sx + cloudShift * r * 0.65, sy - r * 0.42, r * 0.45, r * 0.12, 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(sx - cloudShift * r * 0.55, sy + r * 0.15, r * 0.52, r * 0.11, -0.15, 0, Math.PI * 2);
          ctx.fill();

          // 昼夜切换城市灯火小实验
          if (isExpActive) {
            ctx.fillStyle = 'rgba(6, 11, 35, 0.72)';
            ctx.fillRect(sx - r * 0.05, sy - r, r * 1.1, r * 2);
            const lights = [
              { lx: 0.22, ly: -0.32 },
              { lx: 0.48, ly: -0.18 },
              { lx: 0.32, ly: 0.08 },
              { lx: 0.55, ly: 0.24 },
              { lx: 0.18, ly: 0.36 },
              { lx: 0.42, ly: -0.45 },
              { lx: 0.62, ly: -0.02 },
            ];
            for (const pt of lights) {
              ctx.fillStyle = '#FDE047';
              ctx.beginPath();
              ctx.arc(
                sx + pt.lx * r,
                sy + pt.ly * r,
                Math.max(1.3, r * 0.09),
                0,
                Math.PI * 2
              );
              ctx.fill();
            }
          }
          ctx.restore();
        } else if (body.id === 'moon') {
          const mg = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
          mg.addColorStop(0, '#F8FAFC');
          mg.addColorStop(0.65, '#CBD5E1');
          mg.addColorStop(1, '#64748B');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(100, 116, 139, 0.45)';
          ctx.beginPath();
          ctx.arc(sx - r * 0.25, sy - r * 0.15, r * 0.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(sx + r * 0.3, sy + r * 0.28, r * 0.2, 0, Math.PI * 2);
          ctx.fill();

          if (isExpActive) {
            // 降落小月球车 & 银色月光无线电波
            const ping = (expState.elapsed * 1.2) % 1;
            ctx.beginPath();
            ctx.arc(sx, sy - r, r * (0.4 + ping * 1.5), Math.PI, Math.PI * 2);
            ctx.strokeStyle = `rgba(186, 230, 253, ${1 - ping})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();

            ctx.fillStyle = '#FBBF24';
            ctx.fillRect(sx - r * 0.24, sy - r * 1.38, r * 0.48, r * 0.32);
            ctx.strokeStyle = '#F43F5E';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(sx + r * 0.32, sy - r * 0.95);
            ctx.lineTo(sx + r * 0.32, sy - r * 1.55);
            ctx.stroke();
            ctx.fillStyle = '#F43F5E';
            ctx.fillRect(sx + r * 0.32, sy - r * 1.55, r * 0.35, r * 0.22);
          }
        } else if (body.id === 'mars') {
          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.clip();

          const mGrad = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
          mGrad.addColorStop(0, '#FCA5A5');
          mGrad.addColorStop(0.35, '#EF4444');
          mGrad.addColorStop(1, '#7F1D1D');
          ctx.fillStyle = mGrad;
          ctx.fillRect(sx - r, sy - r, r * 2, r * 2);

          // 白色南北极冠
          ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
          ctx.beginPath();
          ctx.ellipse(sx, sy - r * 0.92, r * 0.45, r * 0.16, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(sx, sy + r * 0.94, r * 0.36, r * 0.13, 0, 0, Math.PI * 2);
          ctx.fill();

          // 铁锈暗斑
          ctx.fillStyle = 'rgba(127, 29, 29, 0.35)';
          ctx.beginPath();
          ctx.ellipse(sx - r * 0.2, sy + r * 0.1, r * 0.35, r * 0.22, -0.3, 0, Math.PI * 2);
          ctx.fill();

          if (isExpActive) {
            // 小火星车轨迹虚线
            ctx.strokeStyle = '#FDE68A';
            ctx.lineWidth = Math.max(1.3, r * 0.08);
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(sx, sy, r * 0.65, -2.5, -0.5);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.restore();

          if (isExpActive) {
            const roverAngle = -Math.PI * 0.8 + ((expState.elapsed * 0.9) % 1) * 1.8;
            const rx = sx + Math.cos(roverAngle) * (r * 1.12);
            const ry = sy + Math.sin(roverAngle) * (r * 1.12);
            ctx.save();
            ctx.translate(rx, ry);
            ctx.rotate(roverAngle + Math.PI / 2);
            ctx.fillStyle = '#F8FAFC';
            ctx.fillRect(-5, -4, 10, 6);
            ctx.fillStyle = '#38BDF8';
            ctx.fillRect(-8, -3, 3, 4);
            ctx.fillRect(5, -3, 3, 4);
            ctx.fillStyle = '#FFB703';
            ctx.beginPath();
            ctx.arc(-3, 3, 2, 0, Math.PI * 2);
            ctx.arc(3, 3, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        } else if (body.id === 'jupiter') {
          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.clip();

          const jBase = ctx.createLinearGradient(sx, sy - r, sx, sy + r);
          jBase.addColorStop(0, '#D97706');
          jBase.addColorStop(0.22, '#FEF3C7');
          jBase.addColorStop(0.42, '#B45309');
          jBase.addColorStop(0.58, '#FDE68A');
          jBase.addColorStop(0.76, '#C2410C');
          jBase.addColorStop(1, '#78350F');
          ctx.fillStyle = jBase;
          ctx.fillRect(sx - r, sy - r, r * 2, r * 2);

          // 木星条纹云带与大红斑
          const spotSpin = isExpActive ? Math.sin(expState.elapsed * 8) * 0.12 : 0;
          const spotX = sx + r * (0.28 + spotSpin);
          const spotY = sy + r * 0.25;
          ctx.fillStyle = isExpActive ? '#EF4444' : '#DC2626';
          ctx.beginPath();
          ctx.ellipse(
            spotX,
            spotY,
            r * (isExpActive ? 0.34 : 0.26),
            r * (isExpActive ? 0.22 : 0.16),
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.strokeStyle = '#FCA5A5';
          ctx.lineWidth = Math.max(1.2, r * 0.05);
          ctx.stroke();

          // 球面立体阴影
          const shadow = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.2, sx, sy, r);
          shadow.addColorStop(0, 'rgba(255,255,255,0.18)');
          shadow.addColorStop(0.7, 'rgba(0,0,0,0)');
          shadow.addColorStop(1, 'rgba(0,0,0,0.42)');
          ctx.fillStyle = shadow;
          ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
          ctx.restore();

          if (isExpActive) {
            // 旋转旋涡风圈
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
            ctx.lineWidth = 1.8;
            for (let k = 0; k < 3; k++) {
              const a = expState.elapsed * 5 + (k * Math.PI * 2) / 3;
              ctx.beginPath();
              ctx.arc(sx, sy, r * (1.2 + k * 0.14), a, a + 1.2);
              ctx.stroke();
            }
          }
        } else if (body.id === 'saturn') {
          const tilt = -0.36;
          const outerRx = r * 2.35;
          const outerRy = r * 0.68;
          const innerRx = r * 1.48;
          const innerRy = r * 0.42;

          // Step 1: 后半部分立体光环（在星球本体后面被遮挡）
          const drawRingHalf = (startAngle: number, endAngle: number) => {
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(tilt);

            ctx.beginPath();
            ctx.ellipse(0, 0, outerRx, outerRy, 0, startAngle, endAngle);
            ctx.strokeStyle = 'rgba(253, 230, 138, 0.62)';
            ctx.lineWidth = Math.max(3, r * 0.28);
            ctx.stroke();

            ctx.beginPath();
            ctx.ellipse(0, 0, (outerRx + innerRx) * 0.5, (outerRy + innerRy) * 0.5, 0, startAngle, endAngle);
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
            ctx.lineWidth = Math.max(2.5, r * 0.22);
            ctx.stroke();

            ctx.beginPath();
            ctx.ellipse(0, 0, innerRx, innerRy, 0, startAngle, endAngle);
            ctx.strokeStyle = 'rgba(254, 243, 199, 0.45)';
            ctx.lineWidth = Math.max(1.8, r * 0.14);
            ctx.stroke();

            ctx.restore();
          };

          drawRingHalf(Math.PI, Math.PI * 2);

          // Step 2: 土星本体
          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.clip();
          const sg = ctx.createLinearGradient(sx, sy - r, sx, sy + r);
          sg.addColorStop(0, '#FEF3C7');
          sg.addColorStop(0.35, '#FBBF24');
          sg.addColorStop(0.7, '#D97706');
          sg.addColorStop(1, '#78350F');
          ctx.fillStyle = sg;
          ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
          ctx.restore();

          // Step 3: 前半部分立体光环（完美压在星球前方）
          drawRingHalf(0, Math.PI);

          if (isExpActive) {
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(tilt);
            for (let i = 0; i < 24; i++) {
              const a = (i / 24) * Math.PI * 2 + expState.elapsed * 2.2;
              const ringR = i % 2 === 0 ? outerRx * 0.92 : innerRx * 1.12;
              const ringY = i % 2 === 0 ? outerRy * 0.92 : innerRy * 1.12;
              const px = Math.cos(a) * ringR;
              const py = Math.sin(a) * ringY;
              drawStarShape(ctx, px, py, Math.max(2.6, r * 0.16), '#FEF08A', 0.9);
            }
            ctx.restore();
          }
        } else if (body.id === 'uranus') {
          // 天王星横躺冰环（几乎垂直）
          const uTilt = 1.44 + (isExpActive ? expState.elapsed * 2.8 : 0);
          const uRx = r * 1.72;
          const uRy = r * 0.46;

          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(uTilt);
          ctx.beginPath();
          ctx.ellipse(0, 0, uRx, uRy, 0, Math.PI, Math.PI * 2);
          ctx.strokeStyle = 'rgba(207, 250, 254, 0.55)';
          ctx.lineWidth = Math.max(1.8, r * 0.12);
          ctx.stroke();
          ctx.restore();

          const ug = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
          ug.addColorStop(0, '#ECFEFF');
          ug.addColorStop(0.55, '#67E8F9');
          ug.addColorStop(1, '#0891B2');
          ctx.fillStyle = ug;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(uTilt);
          ctx.beginPath();
          ctx.ellipse(0, 0, uRx, uRy, 0, 0, Math.PI);
          ctx.strokeStyle = 'rgba(207, 250, 254, 0.72)';
          ctx.lineWidth = Math.max(1.8, r * 0.12);
          ctx.stroke();
          ctx.restore();
        } else if (body.id === 'neptune') {
          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.clip();
          const ng = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
          ng.addColorStop(0, '#93C5FD');
          ng.addColorStop(0.5, '#2563EB');
          ng.addColorStop(1, '#1E3A8A');
          ctx.fillStyle = ng;
          ctx.fillRect(sx - r, sy - r, r * 2, r * 2);

          // 深蓝大黑斑风暴与白色卷云
          ctx.fillStyle = 'rgba(23, 37, 84, 0.7)';
          ctx.beginPath();
          ctx.ellipse(sx - r * 0.15, sy + r * 0.12, r * 0.28, r * 0.17, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
          ctx.lineWidth = Math.max(1.1, r * 0.08);
          ctx.beginPath();
          ctx.moveTo(sx - r * 0.7, sy - r * 0.25);
          ctx.lineTo(sx + r * 0.65, sy - r * 0.32);
          ctx.stroke();
          ctx.restore();

          if (isExpActive) {
            ctx.strokeStyle = '#67E8F9';
            ctx.lineWidth = 1.8;
            for (let g = 0; g < 3; g++) {
              const ga = expState.elapsed * 7 + (g * Math.PI * 2) / 3;
              ctx.beginPath();
              ctx.arc(sx, sy, r * (1.18 + g * 0.16), ga, ga + 1.5);
              ctx.stroke();
            }
          }
        } else if (body.id === 'pluto') {
          const pg = ctx.createRadialGradient(sx - r * 0.25, sy - r * 0.25, r * 0.1, sx, sy, r);
          pg.addColorStop(0, '#F5D0FE');
          pg.addColorStop(0.55, '#C084FC');
          pg.addColorStop(1, '#581C87');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();

          // 冥王星标志性爱心冰原
          const heartScale = isExpActive ? 1 + Math.sin(expState.elapsed * 9) * 0.18 : 1;
          drawHeart(
            ctx,
            sx + r * 0.06,
            sy + r * 0.08,
            r * 0.78 * heartScale,
            isExpActive ? '#FDE2E4' : '#FEF3C7',
            0.92
          );
        } else if (body.id === 'comet') {
          // 彗尾永远指向背离太阳方向
          const awayAngle = Math.atan2(wp.y, wp.x);
          const tailLen = r * (isExpActive ? 11.5 : 7.2);

          // 离子蓝直尾
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(awayAngle);
          const tailGrad = ctx.createLinearGradient(0, 0, tailLen, 0);
          tailGrad.addColorStop(0, 'rgba(186, 230, 253, 0.92)');
          tailGrad.addColorStop(0.45, 'rgba(96, 165, 250, 0.48)');
          tailGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');
          ctx.fillStyle = tailGrad;
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.55);
          ctx.lineTo(tailLen, -r * 1.4);
          ctx.lineTo(tailLen, r * 1.4);
          ctx.lineTo(0, r * 0.55);
          ctx.closePath();
          ctx.fill();

          // 温暖金色尘埃侧尾
          const dustGrad = ctx.createLinearGradient(0, 0, tailLen * 0.8, r * 1.1);
          dustGrad.addColorStop(0, 'rgba(254, 240, 138, 0.58)');
          dustGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = dustGrad;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(tailLen * 0.45, r * 0.9, tailLen * 0.85, r * 1.65);
          ctx.lineTo(tailLen * 0.75, r * 0.35);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // 彗星冰蓝发光核心
          const coma = ctx.createRadialGradient(sx, sy, r * 0.2, sx, sy, r * 1.8);
          coma.addColorStop(0, '#FFFFFF');
          coma.addColorStop(0.45, '#93C5FD');
          coma.addColorStop(1, 'rgba(96, 165, 250, 0)');
          ctx.fillStyle = coma;
          ctx.beginPath();
          ctx.arc(sx, sy, r * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // 选中呼吸外环 / 悬停环
        if (isSelected || isHovered) {
          const ringR = Math.max(r + 7, 16);
          ctx.beginPath();
          ctx.arc(sx, sy, ringR, 0, Math.PI * 2);
          ctx.setLineDash(isSelected ? [5, 4] : [3, 4]);
          ctx.strokeStyle = isSelected ? '#FFB703' : 'rgba(56, 189, 248, 0.8)';
          ctx.lineWidth = isSelected ? 2.2 : 1.5;
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // 精简友好文字标签（保障字号 >= 13px 清晰可读，聚焦或选中/悬停/主行星显示）
        const shouldShowLabel =
          isSelected ||
          isHovered ||
          cam.zoom >= 1.35 ||
          body.id === 'sun' ||
          body.id === 'earth' ||
          body.id === 'jupiter' ||
          body.id === 'saturn';

        if (shouldShowLabel) {
          const labelText = isSelected
            ? `${body.term.zh} ${body.term.en}`
            : body.term.zh;
          ctx.font = isSelected
            ? '700 14px "Nunito", ui-rounded, "PingFang SC", sans-serif'
            : '600 13px "Nunito", ui-rounded, "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          const textW = ctx.measureText(labelText).width;
          const labelY = sy + Math.max(r + 10, 18);
          if (isSelected) {
            ctx.fillStyle = 'rgba(6, 11, 25, 0.82)';
            ctx.beginPath();
            ctx.roundRect(sx - textW * 0.5 - 8, labelY - 3, textW + 16, 22, 11);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 183, 3, 0.65)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          ctx.fillStyle = isSelected ? '#FFB703' : '#E2E8F0';
          ctx.fillText(labelText, sx, labelY);
        }

        ctx.restore();
      }

      lastScreenPosRef.current = newScreenPos;

      // 8. 绘制爆发粒子（太阳风、冥王星爱心、寻宝烟花等）
      for (const p of particlesRef.current) {
        const { sx, sy } = worldToScreen(p.x, p.y);
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        if (p.shape === 'star') {
          drawStarShape(ctx, sx, sy, p.size * Math.min(1.8, cam.zoom), p.color, alpha);
        } else if (p.shape === 'heart') {
          drawHeart(ctx, sx, sy, p.size * Math.min(1.6, cam.zoom), p.color, alpha);
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(sx, sy, p.size * Math.min(1.5, cam.zoom * 0.9), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(drawSolarSystem);
    };

    rafId = requestAnimationFrame(drawSolarSystem);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [computeWorldPositions]);

  // 指针交互：>= 26px 命中半径，支持拖拽漫游与点选天体
  const hitTestBody = useCallback((clientX: number, clientY: number): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;

    let bestId: string | null = null;
    let bestDist = Infinity;

    for (const body of bodiesRef.current) {
      const info = lastScreenPosRef.current[body.id];
      if (!info) continue;
      // 保证点击热区半径至少 26px（直径 >= 52px）
      const hitRadius = Math.max(26, info.r + 10);
      const dist = Math.hypot(px - info.sx, py - info.sy);
      if (dist <= hitRadius && dist < bestDist) {
        bestDist = dist;
        bestId = body.id;
      }
    }
    return bestId;
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    dragRef.current = {
      dragging: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (d.dragging && d.pointerId === e.pointerId) {
      const dx = e.clientX - d.lastX;
      const dy = e.clientY - d.lastY;
      d.moved += Math.hypot(dx, dy);
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      if (d.moved > 5) {
        isFollowingRef.current = false;
        setIsFollowing(false);
        cameraRef.current.x -= dx / cameraRef.current.zoom;
        cameraRef.current.y -= dy / cameraRef.current.zoom;
      }
    } else {
      const hit = hitTestBody(e.clientX, e.clientY);
      if (hit !== hoveredIdRef.current) {
        setHoveredId(hit);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d.dragging || d.pointerId !== e.pointerId) return;
    d.dragging = false;
    d.pointerId = null;

    if (d.moved <= 6) {
      const hit = hitTestBody(e.clientX, e.clientY);
      if (hit) {
        isFollowingRef.current = true;
        setIsFollowing(true);
        onSelectBody(hit);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY < 0 ? 0.18 : -0.18;
    const next = Math.min(3.8, Math.max(0.7, manualZoomRef.current + delta));
    isFollowingRef.current = false;
    setIsFollowing(false);
    manualZoomRef.current = next;
  };

  return (
    <div className="solar-canvas-card">
      <div className="solar-canvas-toolbar" role="toolbar" aria-label="太阳系星图控制栏">
        <button
          type="button"
          className="solar-ctrl-btn solar-pause-btn"
          aria-pressed={isPaused}
          onClick={() => setIsPaused((prev) => !prev)}
        >
          {isPaused ? '▶ 继续公转' : '⏸ 暂停公转'}
        </button>

        <div className="solar-speed-group" role="group" aria-label="行星运行速度">
          {(
            [
              { id: 'slow', label: '慢速观察' },
              { id: 'normal', label: '正常漫游' },
              { id: 'rocket', label: '火箭加速' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`solar-speed-btn${speedMode === item.id ? ' is-active' : ''}`}
              aria-pressed={speedMode === item.id}
              onClick={() => setSpeedMode(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="solar-zoom-group">
          <button
            type="button"
            className="solar-ctrl-btn"
            aria-label="放大星图"
            onClick={() => handleZoomStep(0.35)}
          >
            ＋
          </button>
          <button
            type="button"
            className="solar-ctrl-btn"
            aria-label="缩小星图"
            onClick={() => handleZoomStep(-0.35)}
          >
            －
          </button>
          <button
            type="button"
            className={`solar-ctrl-btn${!isFollowing ? ' is-active-view' : ''}`}
            onClick={handleOverviewReset}
          >
            🔭 看全景
          </button>
        </div>
      </div>

      <div className="solar-canvas-stage" ref={wrapperRef}>
        <canvas
          ref={canvasRef}
          className="solar-canvas-el"
          style={{ cursor: hoveredId ? 'pointer' : 'grab' }}
          aria-label="互动太阳系星空画布，点击任意天体即可查看与听故事"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => setHoveredId(null)}
          onWheel={handleWheel}
        />

        {isQuizMode && (
          <div className="solar-canvas-overlay-tip" role="status">
            🎯 寻宝模式：可以直接在星图上点击找到的星球，或在右侧点大按钮回答！
          </div>
        )}

        {!isQuizMode && visibleExperimentHint && (
          <div className="solar-canvas-overlay-tip is-experiment" role="status">
            ✨ {visibleExperimentHint}
          </div>
        )}
      </div>
    </div>
  );
}
