import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RocketEquipment, RocketStageStep } from '../../types/space';
import { audioService } from '../../services/audioService';

export interface RocketCanvasProps {
  equipments: RocketEquipment[];
  selectedEquipmentId: string;
  activeStageStep: RocketStageStep;
  stageSelectionCount: number;
  isPaused: boolean;
  onTogglePause: () => void;
  activeExperiment: RocketEquipment['experiment'] | null;
  experimentTriggerTick: number;
  onSelectEquipment: (equipmentId: string) => void;
  onIgniteLaunch?: () => void;
  quizFeedback?: { targetId: string; correct: boolean; nonce: number } | null;
  isQuizMode?: boolean;
}

interface BgStar {
  nx: number;
  ny: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
}

interface BurstParticle {
  wx: number;
  wy: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  star: boolean;
}

interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
}

interface ExperimentRuntime {
  id: string | null;
  startedAt: number;
}

const HIT_RADIUS_PX = 30;
const EXPERIMENT_DURATION_MS = 6200;
const MIN_ZOOM = 0.8;
const MAX_ZOOM = 2.6;

const ZONE_CAMERAS: Record<RocketStageStep['cameraZone'], { x: number; y: number; zoom: number }> = {
  pad: { x: -0.56, y: 0.24, zoom: 1.55 },
  orbit: { x: -0.18, y: -0.22, zoom: 1.48 },
  deep: { x: 0.54, y: -0.24, zoom: 1.48 },
  reentry: { x: 0.44, y: 0.28, zoom: 1.62 },
};

function createBgStars(count: number): BgStar[] {
  const palette = ['#F8FAFC', '#BAE6FD', '#FEF08A', '#FDE68A', '#E9D5FF'];
  const list: BgStar[] = [];
  for (let i = 0; i < count; i += 1) {
    const s1 = Math.sin(i * 19.37 + 0.7) * 43758.5453;
    const s2 = Math.sin(i * 73.11 + 2.3) * 24634.6345;
    list.push({
      nx: s1 - Math.floor(s1),
      ny: s2 - Math.floor(s2),
      size: i % 8 === 0 ? 2.1 : i % 3 === 0 ? 1.4 : 0.9,
      alpha: 0.3 + (i % 5) * 0.13,
      phase: i * 0.75,
      color: palette[i % palette.length],
    });
  }
  return list;
}

const BG_STARS = createBgStars(170);

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  color: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outerR : outerR * 0.36;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawPanoramaZones(
  ctx: CanvasRenderingContext2D,
  toScreen: (wx: number, wy: number) => { sx: number; sy: number },
  unitScale: number,
  timeSec: number,
  reducedMotion: boolean
): void {
  // 1. 左下角蔚蓝地球弧线与绿色陆地 + 发射塔架
  const earthCenter = toScreen(-0.88, 0.98);
  const earthR = unitScale * 0.68;

  ctx.save();
  const earthHalo = ctx.createRadialGradient(
    earthCenter.sx,
    earthCenter.sy,
    earthR * 0.88,
    earthCenter.sx,
    earthCenter.sy,
    earthR * 1.18
  );
  earthHalo.addColorStop(0, 'rgba(56, 189, 248, 0.38)');
  earthHalo.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = earthHalo;
  ctx.beginPath();
  ctx.arc(earthCenter.sx, earthCenter.sy, earthR * 1.18, 0, Math.PI * 2);
  ctx.fill();

  const earthFill = ctx.createRadialGradient(
    earthCenter.sx - earthR * 0.25,
    earthCenter.sy - earthR * 0.3,
    earthR * 0.1,
    earthCenter.sx,
    earthCenter.sy,
    earthR
  );
  earthFill.addColorStop(0, '#38BDF8');
  earthFill.addColorStop(0.55, '#0284C7');
  earthFill.addColorStop(1, '#1E3A8A');
  ctx.fillStyle = earthFill;
  ctx.beginPath();
  ctx.arc(earthCenter.sx, earthCenter.sy, earthR, 0, Math.PI * 2);
  ctx.fill();

  // 地球表面绿洲与白云弧
  ctx.save();
  ctx.beginPath();
  ctx.arc(earthCenter.sx, earthCenter.sy, earthR, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(52, 211, 153, 0.58)';
  ctx.beginPath();
  ctx.ellipse(
    earthCenter.sx + earthR * 0.14,
    earthCenter.sy - earthR * 0.65,
    earthR * 0.32,
    earthR * 0.16,
    -0.25,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.fillStyle = 'rgba(248, 250, 252, 0.45)';
  ctx.beginPath();
  ctx.ellipse(
    earthCenter.sx + earthR * 0.35,
    earthCenter.sy - earthR * 0.52,
    earthR * 0.26,
    earthR * 0.06,
    0.2,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // 发射台水泥坪与红色钢铁发射塔架
  const padPos = toScreen(-0.74, 0.41);
  const towerH = unitScale * 0.21;
  const towerX = padPos.sx - unitScale * 0.068;
  ctx.fillStyle = '#475569';
  ctx.fillRect(padPos.sx - unitScale * 0.11, padPos.sy, unitScale * 0.2, unitScale * 0.025);
  ctx.strokeStyle = '#F97316';
  ctx.lineWidth = Math.max(2, unitScale * 0.01);
  ctx.strokeRect(towerX, padPos.sy - towerH, unitScale * 0.036, towerH);
  // 塔架横斜撑
  ctx.lineWidth = Math.max(1.2, unitScale * 0.005);
  for (let i = 1; i <= 4; i += 1) {
    const yy = padPos.sy - (towerH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(towerX, yy);
    ctx.lineTo(towerX + unitScale * 0.036, yy);
    ctx.stroke();
  }
  // 塔顶信号小灯
  const beaconAlpha = reducedMotion ? 0.85 : 0.45 + 0.55 * Math.sin(timeSec * 4.5);
  ctx.fillStyle = `rgba(251, 113, 133, ${beaconAlpha})`;
  ctx.beginPath();
  ctx.arc(towerX + unitScale * 0.018, padPos.sy - towerH - 5, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. 中部近地轨道青色虚线光弧
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.26)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(earthCenter.sx, earthCenter.sy, unitScale * 1.24, -1.48, -0.45);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 3. 右上角银白月球面（带圆润环形山）与红橙火星沙坡
  const moonCenter = toScreen(0.32, -0.58);
  const moonR = unitScale * 0.22;
  ctx.save();
  const moonGrad = ctx.createRadialGradient(
    moonCenter.sx - moonR * 0.3,
    moonCenter.sy - moonR * 0.3,
    moonR * 0.1,
    moonCenter.sx,
    moonCenter.sy,
    moonR
  );
  moonGrad.addColorStop(0, '#F1F5F9');
  moonGrad.addColorStop(0.7, '#CBD5E1');
  moonGrad.addColorStop(1, '#64748B');
  ctx.fillStyle = moonGrad;
  ctx.beginPath();
  ctx.arc(moonCenter.sx, moonCenter.sy, moonR, 0, Math.PI * 2);
  ctx.fill();
  // 月球环形山阴影
  ctx.fillStyle = 'rgba(100, 116, 139, 0.38)';
  ctx.beginPath();
  ctx.arc(moonCenter.sx - moonR * 0.32, moonCenter.sy + moonR * 0.15, moonR * 0.16, 0, Math.PI * 2);
  ctx.arc(moonCenter.sx + moonR * 0.25, moonCenter.sy - moonR * 0.22, moonR * 0.12, 0, Math.PI * 2);
  ctx.arc(moonCenter.sx + moonR * 0.1, moonCenter.sy + moonR * 0.36, moonR * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 火星红橙沙丘坡地
  const marsCenter = toScreen(0.73, 0.08);
  const marsR = unitScale * 0.24;
  ctx.save();
  const marsGlow = ctx.createRadialGradient(
    marsCenter.sx,
    marsCenter.sy,
    marsR * 0.8,
    marsCenter.sx,
    marsCenter.sy,
    marsR * 1.25
  );
  marsGlow.addColorStop(0, 'rgba(251, 113, 133, 0.28)');
  marsGlow.addColorStop(1, 'rgba(251, 113, 133, 0)');
  ctx.fillStyle = marsGlow;
  ctx.beginPath();
  ctx.arc(marsCenter.sx, marsCenter.sy, marsR * 1.25, 0, Math.PI * 2);
  ctx.fill();

  const marsGrad = ctx.createRadialGradient(
    marsCenter.sx - marsR * 0.28,
    marsCenter.sy - marsR * 0.3,
    marsR * 0.1,
    marsCenter.sx,
    marsCenter.sy,
    marsR
  );
  marsGrad.addColorStop(0, '#FDA4AF');
  marsGrad.addColorStop(0.5, '#EA580C');
  marsGrad.addColorStop(1, '#7C2D12');
  ctx.fillStyle = marsGrad;
  ctx.beginPath();
  ctx.arc(marsCenter.sx, marsCenter.sy, marsR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. 右下角大气层降落伞返航地球弧线
  const returnEarth = toScreen(0.76, 0.96);
  const returnR = unitScale * 0.56;
  ctx.save();
  const atmoGlow = ctx.createRadialGradient(
    returnEarth.sx,
    returnEarth.sy,
    returnR * 0.85,
    returnEarth.sx,
    returnEarth.sy,
    returnR * 1.22
  );
  atmoGlow.addColorStop(0, 'rgba(251, 146, 60, 0.36)');
  atmoGlow.addColorStop(0.55, 'rgba(56, 189, 248, 0.24)');
  atmoGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = atmoGlow;
  ctx.beginPath();
  ctx.arc(returnEarth.sx, returnEarth.sy, returnR * 1.22, 0, Math.PI * 2);
  ctx.fill();

  const returnFill = ctx.createRadialGradient(
    returnEarth.sx - returnR * 0.25,
    returnEarth.sy - returnR * 0.25,
    returnR * 0.1,
    returnEarth.sx,
    returnEarth.sy,
    returnR
  );
  returnFill.addColorStop(0, '#7DD3FC');
  returnFill.addColorStop(0.6, '#0369A1');
  returnFill.addColorStop(1, '#0F172A');
  ctx.fillStyle = returnFill;
  ctx.beginPath();
  ctx.arc(returnEarth.sx, returnEarth.sy, returnR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. 四步冒险航线虚线光带（发射 -> 轨道 -> 深空 -> 返航）
  const pPad = toScreen(-0.74, 0.26);
  const pOrbit = toScreen(-0.18, -0.22);
  const pDeep = toScreen(0.54, -0.26);
  const pReturn = toScreen(0.48, 0.34);

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 183, 3, 0.28)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(pPad.sx, pPad.sy);
  ctx.quadraticCurveTo(pPad.sx + unitScale * 0.1, pOrbit.sy + unitScale * 0.08, pOrbit.sx, pOrbit.sy);
  ctx.quadraticCurveTo((pOrbit.sx + pDeep.sx) * 0.5, pOrbit.sy - unitScale * 0.12, pDeep.sx, pDeep.sy);
  ctx.quadraticCurveTo(pDeep.sx + unitScale * 0.12, (pDeep.sy + pReturn.sy) * 0.5, pReturn.sx, pReturn.sy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawEquipmentSprite(
  ctx: CanvasRenderingContext2D,
  item: RocketEquipment,
  sx: number,
  sy: number,
  scale: number,
  timeSec: number,
  isSelected: boolean,
  isHovered: boolean,
  activeExpId: string | null,
  expElapsedSec: number,
  reducedMotion: boolean
): void {
  const s = Math.max(0.8, Math.min(1.45, scale));

  ctx.save();
  ctx.translate(sx, sy);

  // 柔和微动（尊重 reducedMotion）
  if (!reducedMotion && !activeExpId) {
    if (item.id === 'spacesuit' || item.id === 'space-station' || item.id === 'satellite') {
      ctx.translate(0, Math.sin(timeSec * 2 + sx * 0.02) * 2.8);
    } else if (item.id === 'return-capsule') {
      ctx.rotate(Math.sin(timeSec * 1.8) * 0.06);
    }
  }

  // 根据各装备定制精绘图形
  if (item.id === 'launch-rocket') {
    const launching = activeExpId === 'launch-blast';
    const flameBoost = launching ? 1.55 + Math.sin(expElapsedSec * 28) * 0.3 : 1;
    // 待命及起飞火焰
    if (launching || !reducedMotion) {
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(-6 * s, 14 * s);
      ctx.lineTo(0, (24 + 8 * flameBoost) * s);
      ctx.lineTo(6 * s, 14 * s);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-3.2 * s, 14 * s);
      ctx.lineTo(0, (20 + 5 * flameBoost) * s);
      ctx.lineTo(3.2 * s, 14 * s);
      ctx.closePath();
      ctx.fill();
    }
    // 红色尾翼
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(-7 * s, 5 * s);
    ctx.lineTo(-14 * s, 15 * s);
    ctx.lineTo(-6 * s, 14 * s);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(7 * s, 5 * s);
    ctx.lineTo(14 * s, 15 * s);
    ctx.lineTo(6 * s, 14 * s);
    ctx.closePath();
    ctx.fill();
    // 白色箭身
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(0, -22 * s);
    ctx.quadraticCurveTo(8.5 * s, -10 * s, 7.2 * s, 14 * s);
    ctx.lineTo(-7.2 * s, 14 * s);
    ctx.quadraticCurveTo(-8.5 * s, -10 * s, 0, -22 * s);
    ctx.fill();
    // 红色整流罩
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(0, -22 * s);
    ctx.quadraticCurveTo(6 * s, -15 * s, 6.6 * s, -9 * s);
    ctx.lineTo(-6.6 * s, -9 * s);
    ctx.quadraticCurveTo(-6 * s, -15 * s, 0, -22 * s);
    ctx.fill();
    // 蓝色舷窗
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -1 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (item.id === 'spacesuit') {
    const flipping = activeExpId === 'jetpack-float' && !reducedMotion;
    if (flipping) {
      ctx.rotate(expElapsedSec * 5.2);
    }
    // 喷气背包
    ctx.fillStyle = '#38BDF8';
    drawRoundedRectPath(ctx, -13 * s, -7 * s, 5 * s, 14 * s, 2.5 * s);
    ctx.fill();
    drawRoundedRectPath(ctx, 8 * s, -7 * s, 5 * s, 14 * s, 2.5 * s);
    ctx.fill();
    // 身体
    ctx.fillStyle = '#E2E8F0';
    drawRoundedRectPath(ctx, -9.5 * s, -3 * s, 19 * s, 17 * s, 6 * s);
    ctx.fill();
    // 腿脚
    drawRoundedRectPath(ctx, -8 * s, 12 * s, 6 * s, 7 * s, 2.5 * s);
    ctx.fill();
    drawRoundedRectPath(ctx, 2 * s, 12 * s, 6 * s, 7 * s, 2.5 * s);
    ctx.fill();
    // 胸控面板
    ctx.fillStyle = '#1E293B';
    drawRoundedRectPath(ctx, -4.5 * s, 1 * s, 9 * s, 6 * s, 1.8 * s);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(-2 * s, 4 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(2 * s, 4 * s, 1.3 * s, 0, Math.PI * 2);
    ctx.fill();
    // 头盔与金色面罩
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, -10 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.ellipse(0, -10 * s, 6.4 * s, 4.8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.id === 'space-station') {
    const wingGlow = activeExpId === 'solar-wings' ? 1.25 : 1;
    // 左右大太阳翼
    ctx.fillStyle = activeExpId === 'solar-wings' ? '#FDE047' : '#FFB703';
    const wingW = 13 * s * wingGlow;
    drawRoundedRectPath(ctx, -18 * s - (wingW - 13 * s), -12 * s, wingW, 6.5 * s, 1.5 * s);
    ctx.fill();
    drawRoundedRectPath(ctx, 5 * s, -12 * s, wingW, 6.5 * s, 1.5 * s);
    ctx.fill();
    drawRoundedRectPath(ctx, -18 * s - (wingW - 13 * s), 5.5 * s, wingW, 6.5 * s, 1.5 * s);
    ctx.fill();
    drawRoundedRectPath(ctx, 5 * s, 5.5 * s, wingW, 6.5 * s, 1.5 * s);
    ctx.fill();
    // 支架
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16 * s, -8.8 * s);
    ctx.lineTo(16 * s, -8.8 * s);
    ctx.moveTo(-16 * s, 8.8 * s);
    ctx.lineTo(16 * s, 8.8 * s);
    ctx.stroke();
    // 核心舱与实验舱
    ctx.fillStyle = '#F8FAFC';
    drawRoundedRectPath(ctx, -3.5 * s, -16 * s, 7 * s, 32 * s, 3.5 * s);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    drawRoundedRectPath(ctx, -12 * s, -3.5 * s, 24 * s, 7 * s, 3.5 * s);
    ctx.fill();
    ctx.fillStyle = activeExpId === 'solar-wings' ? '#FEF08A' : '#E0F2FE';
    ctx.beginPath();
    ctx.arc(0, 0, 2.8 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.id === 'satellite') {
    ctx.save();
    ctx.rotate(-0.42);
    // 蓝色太阳能翼
    ctx.fillStyle = '#60A5FA';
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1.2;
    drawRoundedRectPath(ctx, -20 * s, -5 * s, 12 * s, 10 * s, 2 * s);
    ctx.fill();
    ctx.stroke();
    drawRoundedRectPath(ctx, 8 * s, -5 * s, 12 * s, 10 * s, 2 * s);
    ctx.fill();
    ctx.stroke();
    // 连接杆
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-8 * s, 0);
    ctx.lineTo(8 * s, 0);
    ctx.stroke();
    // 金色主机
    ctx.fillStyle = '#FDE047';
    drawRoundedRectPath(ctx, -6 * s, -6 * s, 12 * s, 12 * s, 2.5 * s);
    ctx.fill();
    // 天线锅
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 10 * s, 5.5 * s, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.restore();
  } else if (item.id === 'lunar-rover') {
    // 兔耳朵太阳翼
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 1;
    ctx.save();
    ctx.translate(-6 * s, -9 * s);
    ctx.rotate(-0.2);
    drawRoundedRectPath(ctx, -2.5 * s, -6 * s, 5 * s, 11 * s, 1.5 * s);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(6 * s, -9 * s);
    ctx.rotate(0.2);
    drawRoundedRectPath(ctx, -2.5 * s, -6 * s, 5 * s, 11 * s, 1.5 * s);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    // 车体
    ctx.fillStyle = '#FBBF24';
    drawRoundedRectPath(ctx, -11 * s, -4 * s, 22 * s, 11 * s, 3 * s);
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    drawRoundedRectPath(ctx, -8 * s, -2 * s, 16 * s, 6.5 * s, 2 * s);
    ctx.fill();
    // 探测机械臂
    const armReach = activeExpId === 'lunar-radar' ? 6 * s : 0;
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10 * s, 1 * s);
    ctx.lineTo((16 + armReach * 0.6) * s, -2 * s);
    ctx.lineTo((18 + armReach) * s, 4 * s);
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc((18 + armReach) * s, 4.5 * s, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();
    // 三只大轮子
    for (const wxOff of [-8, 0, 8]) {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(wxOff * s, 10 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (item.id === 'mars-rover') {
    // 蓝色蝴蝶太阳翼
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-6 * s, -1 * s);
    ctx.lineTo(-19 * s, -8 * s);
    ctx.lineTo(-16 * s, 5 * s);
    ctx.lineTo(-6 * s, 4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6 * s, -1 * s);
    ctx.lineTo(19 * s, -8 * s);
    ctx.lineTo(16 * s, 5 * s);
    ctx.lineTo(6 * s, 4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 车身
    ctx.fillStyle = '#FB7185';
    drawRoundedRectPath(ctx, -8 * s, -3 * s, 16 * s, 10 * s, 3 * s);
    ctx.fill();
    // 相机脑袋
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -3 * s);
    ctx.lineTo(0, -11 * s);
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    drawRoundedRectPath(ctx, -5.5 * s, -16 * s, 11 * s, 6 * s, 2 * s);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-2.5 * s, -13 * s, 1.5 * s, 0, Math.PI * 2);
    ctx.arc(2.5 * s, -13 * s, 1.5 * s, 0, Math.PI * 2);
    ctx.fill();
    // 轮子
    for (const wxOff of [-6.5, 0, 6.5]) {
      ctx.fillStyle = '#7C2D12';
      ctx.strokeStyle = '#FDBA74';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(wxOff * s, 10 * s, 3.6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (item.id === 'space-telescope') {
    const bloom = activeExpId === 'mirror-bloom' ? 1.18 : 1;
    // 紫色多层遮阳底座
    ctx.fillStyle = '#A855F7';
    ctx.beginPath();
    ctx.moveTo(-16 * s, 11 * s);
    ctx.lineTo(0, 4 * s);
    ctx.lineTo(16 * s, 11 * s);
    ctx.lineTo(11 * s, 17 * s);
    ctx.lineTo(-11 * s, 17 * s);
    ctx.closePath();
    ctx.fill();
    // 金色蜂巢镜片花朵
    const hexPts = [
      { ox: 0, oy: -4 },
      { ox: 0, oy: -12 },
      { ox: 0, oy: 4 },
      { ox: -7, oy: -8 },
      { ox: 7, oy: -8 },
      { ox: -7, oy: 0 },
      { ox: 7, oy: 0 },
    ];
    for (const pt of hexPts) {
      ctx.fillStyle = activeExpId === 'mirror-bloom' ? '#FEF08A' : '#FACC15';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(pt.ox * s * bloom, pt.oy * s * bloom, 3.8 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(0, -4 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.id === 'return-capsule') {
    const chuteScale =
      activeExpId === 'chute-open'
        ? 1.15 + Math.min(0.45, expElapsedSec * 0.8)
        : 1;
    // 巨大红白大降落伞
    ctx.save();
    ctx.scale(chuteScale, chuteScale);
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, -3 * s, 15 * s, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.moveTo(-5.5 * s, -3 * s);
    ctx.quadraticCurveTo(0, -21 * s, 5.5 * s, -3 * s);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-15 * s, -3 * s);
    ctx.arc(0, -3 * s, 15 * s, Math.PI, Math.PI * 1.25);
    ctx.lineTo(-9 * s, -3 * s);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(15 * s, -3 * s);
    ctx.arc(0, -3 * s, 15 * s, 0, -Math.PI * 0.25, true);
    ctx.lineTo(9 * s, -3 * s);
    ctx.closePath();
    ctx.fill();

    // 伞绳
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12 * s, -3 * s);
    ctx.lineTo(-4 * s, 7 * s);
    ctx.moveTo(0, -3 * s);
    ctx.lineTo(0, 7 * s);
    ctx.moveTo(12 * s, -3 * s);
    ctx.lineTo(4 * s, 7 * s);
    ctx.stroke();
    ctx.restore();

    // 返回舱小铃铛
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-5 * s, 7 * s);
    ctx.lineTo(5 * s, 7 * s);
    ctx.lineTo(7 * s, 16 * s);
    ctx.quadraticCurveTo(0, 19 * s, -7 * s, 16 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    drawRoundedRectPath(ctx, -3 * s, 9.5 * s, 6 * s, 2.8 * s, 1.4 * s);
    ctx.fill();
  }

  ctx.restore();

  // 选中态与悬停态呼吸环
  if (isSelected || isHovered) {
    ctx.save();
    ctx.strokeStyle = isSelected ? '#FFB703' : 'rgba(125, 211, 252, 0.85)';
    ctx.lineWidth = isSelected ? 2.4 : 1.6;
    ctx.setLineDash(isSelected ? [5, 4] : [3, 4]);
    ctx.beginPath();
    ctx.arc(sx, sy, (isSelected ? 27 : 24) * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 清晰高对比中文名称胶囊标签
  ctx.save();
  ctx.font = isSelected
    ? '700 14px "Nunito", ui-rounded, "PingFang SC", sans-serif'
    : '600 14px "Nunito", ui-rounded, "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = item.term.zh;
  const textW = ctx.measureText(label).width;
  const pillW = textW + 14;
  const pillH = 22;
  const pillY = sy + 24 * s;
  ctx.fillStyle = isSelected ? 'rgba(11, 19, 43, 0.94)' : 'rgba(6, 11, 25, 0.78)';
  ctx.strokeStyle = isSelected ? 'rgba(255, 183, 3, 0.85)' : 'rgba(148, 179, 255, 0.32)';
  ctx.lineWidth = 1.2;
  drawRoundedRectPath(ctx, sx - pillW * 0.5, pillY, pillW, pillH, 11);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isSelected ? '#FFE39B' : '#E2ECFF';
  ctx.fillText(label, sx, pillY + pillH * 0.5 + 0.5);
  ctx.restore();
}

function drawEquipmentExperimentEffect(
  ctx: CanvasRenderingContext2D,
  expId: string,
  elapsedSec: number,
  screenMap: Map<string, { sx: number; sy: number }>,
  toScreen: (wx: number, wy: number) => { sx: number; sy: number },
  unitScale: number,
  viewWidth: number,
  viewHeight: number,
  reducedMotion: boolean
): void {
  const totalSec = EXPERIMENT_DURATION_MS / 1000;
  const fade = elapsedSec > totalSec * 0.82 ? Math.max(0, (totalSec - elapsedSec) / (totalSec * 0.18)) : 1;

  ctx.save();
  ctx.globalAlpha = fade;

  if (expId === 'launch-blast') {
    const countdownDuration = 0.82;
    const launchStart = toScreen(-0.74, 0.34);
    const launchEnd = toScreen(-0.14, -0.34);

    if (reducedMotion) {
      // 减少动态下直接展示柔和轨迹线与中心完成提示
      ctx.strokeStyle = 'rgba(255, 183, 3, 0.78)';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(launchStart.sx, launchStart.sy);
      ctx.quadraticCurveTo(
        (launchStart.sx + launchEnd.sx) * 0.42,
        launchEnd.sy - 20,
        launchEnd.sx,
        launchEnd.sy
      );
      ctx.stroke();
      ctx.setLineDash([]);
      drawFourPointStar(ctx, launchEnd.sx, launchEnd.sy, 14, '#FDE047', 0.9);
      drawFourPointStar(ctx, launchEnd.sx - 18, launchEnd.sy + 12, 9, '#38BDF8', 0.85);
      drawFourPointStar(ctx, launchEnd.sx + 20, launchEnd.sy + 10, 10, '#FB7185', 0.85);

      const bannerW = Math.min(viewWidth - 32, 310);
      const bannerH = 56;
      const bx = (viewWidth - bannerW) * 0.5;
      const by = viewHeight * 0.2;
      ctx.fillStyle = 'rgba(11, 19, 43, 0.92)';
      ctx.strokeStyle = '#FFB703';
      ctx.lineWidth = 2.5;
      drawRoundedRectPath(ctx, bx, by, bannerW, bannerH, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFE08A';
      ctx.font = '800 22px "Nunito", ui-rounded, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🚀 发射成功！火箭飞入太空', viewWidth * 0.5, by + bannerH * 0.5);
      ctx.restore();
      return;
    }

    // 倒计时大字：3 -> 2 -> 1 -> 🚀 起飞！
    let countdownText = '';
    if (elapsedSec < 0.25) {
      countdownText = '3';
    } else if (elapsedSec < 0.5) {
      countdownText = '2';
    } else if (elapsedSec < 0.78) {
      countdownText = '1';
    } else if (elapsedSec < 1.85) {
      countdownText = '🚀 起飞！';
    }

    if (countdownText) {
      const boxW = countdownText.length > 2 ? 220 : 108;
      const boxH = 82;
      const bx = (viewWidth - boxW) * 0.5;
      const by = viewHeight * 0.32 - boxH * 0.5;
      ctx.fillStyle = 'rgba(6, 11, 25, 0.88)';
      ctx.strokeStyle = '#FFB703';
      ctx.lineWidth = 3;
      drawRoundedRectPath(ctx, bx, by, boxW, boxH, 22);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = countdownText.length > 2 ? '#FFE08A' : '#FFFFFF';
      ctx.font =
        countdownText.length > 2
          ? '800 32px "Nunito", ui-rounded, "PingFang SC", sans-serif'
          : '800 44px "Nunito", ui-rounded, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(countdownText, viewWidth * 0.5, by + boxH * 0.5 + 1);
    }

    // 发射塔底座白烟滚滚
    if (elapsedSec >= 0.45 && elapsedSec <= 2.6) {
      for (let i = 0; i < 8; i += 1) {
        const puffPhase = ((elapsedSec - 0.45) * 1.4 + i * 0.14) % 1;
        const px = launchStart.sx + (i - 3.5) * 8 * (1 + puffPhase);
        const py = launchStart.sy + 14 - puffPhase * 12;
        ctx.fillStyle = `rgba(241, 245, 249, ${(1 - puffPhase) * 0.55})`;
        ctx.beginPath();
        ctx.arc(px, py, 6 + puffPhase * 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 火箭拖着橘金尾焰冲入高空轨道
    if (elapsedSec >= countdownDuration) {
      const flyT = Math.min(1, (elapsedSec - countdownDuration) / 1.8);
      const easeT = 1 - Math.pow(1 - flyT, 2.2);
      const ctrlX = (launchStart.sx + launchEnd.sx) * 0.4;
      const ctrlY = launchEnd.sy - unitScale * 0.08;
      const inv = 1 - easeT;
      const rx = inv * inv * launchStart.sx + 2 * inv * easeT * ctrlX + easeT * easeT * launchEnd.sx;
      const ry = inv * inv * launchStart.sy + 2 * inv * easeT * ctrlY + easeT * easeT * launchEnd.sy;

      // 橘金色火焰航迹
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.72)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let k = 0; k <= 16; k += 1) {
        const st = Math.max(0, easeT - (k / 16) * 0.45);
        const sInv = 1 - st;
        const px = sInv * sInv * launchStart.sx + 2 * sInv * st * ctrlX + st * st * launchEnd.sx;
        const py = sInv * sInv * launchStart.sy + 2 * sInv * st * ctrlY + st * st * launchEnd.sy;
        if (k === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      // 飞驰火箭头
      const angle = Math.atan2(launchEnd.sy - launchStart.sy, launchEnd.sx - launchStart.sx) + Math.PI * 0.5;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(angle * (1 - easeT * 0.2));
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-6, 8);
      ctx.lineTo(0, 26);
      ctx.lineTo(6, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(7, 8);
      ctx.lineTo(-7, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(4, -5);
      ctx.lineTo(-4, -5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 入轨烟花星星爆发
      if (flyT > 0.72) {
        const burstProgress = (flyT - 0.72) / 0.28;
        const fwColors = ['#FDE047', '#38BDF8', '#FB7185', '#34D399'];
        for (let i = 0; i < 14; i += 1) {
          const a = (i * Math.PI * 2) / 14;
          const dist = 10 + burstProgress * 58 + (elapsedSec - countdownDuration - 1.3) * 14;
          drawFourPointStar(
            ctx,
            launchEnd.sx + Math.cos(a) * dist,
            launchEnd.sy + Math.sin(a) * dist,
            5.5,
            fwColors[i % fwColors.length],
            Math.max(0, 1 - Math.max(0, elapsedSec - 3.6) * 0.5)
          );
        }
      }
    }
  } else if (expId === 'jetpack-float') {
    const pos = screenMap.get('spacesuit');
    if (pos) {
      for (let i = 0; i < 12; i += 1) {
        const a = (i * Math.PI * 2) / 12 + (reducedMotion ? 0 : elapsedSec * 3);
        const r = reducedMotion ? 32 : 24 + ((elapsedSec * 28 + i * 7) % 34);
        ctx.fillStyle = i % 2 === 0 ? '#7DD3FC' : '#E0F2FE';
        ctx.beginPath();
        ctx.arc(pos.sx + Math.cos(a) * r, pos.sy + Math.sin(a) * r, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (expId === 'solar-wings') {
    const pos = screenMap.get('space-station');
    if (pos) {
      for (let w = 0; w < 3; w += 1) {
        const wave = reducedMotion ? 0.45 : (elapsedSec * 0.8 + w * 0.33) % 1;
        ctx.strokeStyle = `rgba(255, 183, 3, ${(1 - wave) * 0.85})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pos.sx, pos.sy, 24 + wave * 48, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (expId === 'gps-wave') {
    const pos = screenMap.get('satellite');
    const earthTarget = toScreen(-0.62, 0.44);
    if (pos) {
      for (let i = 0; i < 3; i += 1) {
        const wave = reducedMotion ? (i + 1) * 0.3 : (elapsedSec * 0.85 + i * 0.33) % 1;
        const r = 16 + wave * 64;
        ctx.strokeStyle = `rgba(52, 211, 153, ${(1 - wave) * 0.9})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(pos.sx, pos.sy, r, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(pos.sx, pos.sy);
      ctx.lineTo(earthTarget.sx, earthTarget.sy);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (expId === 'lunar-radar') {
    const pos = screenMap.get('lunar-rover');
    if (pos) {
      const sweep = reducedMotion ? 0.6 : (elapsedSec * 1.1) % 1;
      ctx.strokeStyle = `rgba(250, 204, 21, ${(1 - sweep) * 0.9})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(pos.sx + 20, pos.sy + 4, 10 + sweep * 46, -0.7, 0.7);
      ctx.stroke();
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.arc(pos.sx + 26, pos.sy + 6, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (expId === 'mars-laser') {
    const pos = screenMap.get('mars-rover');
    if (pos) {
      const rockX = pos.sx + 44;
      const rockY = pos.sy + 8;
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.arc(rockX, rockY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pos.sx + 4, pos.sy - 13);
      ctx.lineTo(rockX, rockY);
      ctx.stroke();
      drawFourPointStar(ctx, rockX, rockY, 10 + (reducedMotion ? 0 : Math.sin(elapsedSec * 12) * 3), '#A7F3D0', 0.95);
    }
  } else if (expId === 'mirror-bloom') {
    const pos = screenMap.get('space-telescope');
    if (pos) {
      for (let i = 0; i < 6; i += 1) {
        const a = (i * Math.PI) / 3 + (reducedMotion ? 0 : elapsedSec * 0.45);
        const len = 34 + (reducedMotion ? 0 : Math.sin(elapsedSec * 4 + i) * 10);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(pos.sx + Math.cos(a) * 14, pos.sy - 4 + Math.sin(a) * 14);
        ctx.lineTo(pos.sx + Math.cos(a) * len, pos.sy - 4 + Math.sin(a) * len);
        ctx.stroke();
      }
    }
  } else if (expId === 'chute-open') {
    const pos = screenMap.get('return-capsule');
    if (pos) {
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
      ctx.lineWidth = 2.6;
      for (let i = -1; i <= 1; i += 1) {
        const offset = reducedMotion ? 0 : Math.sin(elapsedSec * 3 + i) * 5;
        ctx.beginPath();
        ctx.moveTo(pos.sx + i * 16, pos.sy - 26);
        ctx.lineTo(pos.sx + i * 18 + offset, pos.sy - 44);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

export function RocketCanvas({
  equipments,
  selectedEquipmentId,
  activeStageStep,
  stageSelectionCount,
  isPaused,
  onTogglePause,
  activeExperiment,
  experimentTriggerTick,
  onSelectEquipment,
  onIgniteLaunch,
  quizFeedback,
  isQuizMode = false,
}: RocketCanvasProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const screenMapRef = useRef<Map<string, { sx: number; sy: number }>>(new Map());
  const cameraRef = useRef<CameraState>({
    x: 0,
    y: 0,
    zoom: 1,
    targetX: 0,
    targetY: 0,
    targetZoom: 1,
  });

  const expRuntimeRef = useRef<ExperimentRuntime>({
    id: null,
    startedAt: 0,
  });

  const particlesRef = useRef<BurstParticle[]>([]);
  const localSfxTimerRef = useRef<number | null>(null);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
  });

  const propsRef = useRef({
    equipments,
    selectedEquipmentId,
    isPaused,
    hoveredId,
    reducedMotion,
  });
  propsRef.current = {
    equipments,
    selectedEquipmentId,
    isPaused,
    hoveredId,
    reducedMotion,
  };

  // 检测 prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mq.matches);
      const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener('change', listener);
      return () => mq.removeEventListener('change', listener);
    } catch {
      return;
    }
  }, []);

  // 卸载清理本地定时器
  useEffect(() => {
    return () => {
      if (localSfxTimerRef.current !== null) {
        window.clearTimeout(localSfxTimerRef.current);
      }
    };
  }, []);

  // 切换任务阶段时聚焦对应相机区域
  useEffect(() => {
    if (stageSelectionCount === 0) {
      return;
    }
    const zoneCam = ZONE_CAMERAS[activeStageStep.cameraZone];
    if (zoneCam) {
      cameraRef.current.targetX = zoneCam.x;
      cameraRef.current.targetY = zoneCam.y;
      cameraRef.current.targetZoom = zoneCam.zoom;
    }
  }, [activeStageStep.cameraZone, stageSelectionCount]);

  // 响应外部动手实验激活
  useEffect(() => {
    if (activeExperiment && experimentTriggerTick > 0) {
      expRuntimeRef.current = {
        id: activeExperiment.id,
        startedAt: performance.now(),
      };
      if (activeExperiment.id === 'launch-blast') {
        cameraRef.current.targetX = -0.25;
        cameraRef.current.targetY = 0;
        cameraRef.current.targetZoom = 1.12;
      } else {
        const target = equipments.find((e) => e.experiment.id === activeExperiment.id);
        if (target) {
          cameraRef.current.targetX = target.position.x * 0.65;
          cameraRef.current.targetY = target.position.y * 0.65;
          cameraRef.current.targetZoom = 1.45;
        }
      }
    } else if (!activeExperiment) {
      expRuntimeRef.current.id = null;
    }
  }, [activeExperiment, equipments, experimentTriggerTick]);

  // 响应寻宝答对/答错粒子反馈
  useEffect(() => {
    if (!quizFeedback || quizFeedback.nonce === 0) return;
    const target = equipments.find((e) => e.id === quizFeedback.targetId);
    if (!target) return;

    const colors = quizFeedback.correct
      ? ['#FFB703', '#38BDF8', '#34D399', '#FDE047', '#FB7185']
      : ['#FB7185', '#FBBF24'];
    const count = reducedMotion ? 10 : quizFeedback.correct ? 32 : 12;

    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const spd = reducedMotion ? 0.08 : quizFeedback.correct ? 0.22 + Math.random() * 0.35 : 0.14 + Math.random() * 0.18;
      particlesRef.current.push({
        wx: target.position.x,
        wy: target.position.y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0,
        maxLife: quizFeedback.correct ? 1.25 : 0.85,
        size: quizFeedback.correct ? 6.5 : 4.5,
        color: colors[i % colors.length],
        star: quizFeedback.correct,
      });
    }
  }, [equipments, quizFeedback, reducedMotion]);

  // 主 Canvas 渲染循环
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    let viewWidth = container.clientWidth || 720;
    let viewHeight = container.clientHeight || 460;

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(280, Math.floor(rect.width));
      const h = Math.max(300, Math.floor(rect.height));
      viewWidth = w;
      viewHeight = h;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    observer?.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const timeSec = now / 1000;

      const {
        equipments: currentEquips,
        selectedEquipmentId: currentSelected,
        isPaused: paused,
        hoveredId: currentHovered,
        reducedMotion: reduceMotion,
      } = propsRef.current;

      const cam = cameraRef.current;
      const lerp = reduceMotion ? 1 : 1 - Math.exp(-dt * 6.2);
      cam.x += (cam.targetX - cam.x) * lerp;
      cam.y += (cam.targetY - cam.y) * lerp;
      cam.zoom += (cam.targetZoom - cam.zoom) * lerp;

      const unitScale = Math.min(viewWidth / 2.15, viewHeight / 1.48) * cam.zoom;
      const toScreen = (wx: number, wy: number) => ({
        sx: viewWidth * 0.5 + (wx - cam.x) * unitScale,
        sy: viewHeight * 0.5 + (wy - cam.y) * unitScale,
      });

      // 1. 更新粒子状态
      if (particlesRef.current.length > 0) {
        const nextParticles: BurstParticle[] = [];
        for (const p of particlesRef.current) {
          p.life += dt;
          if (p.life < p.maxLife) {
            p.wx += p.vx * dt;
            p.wy += p.vy * dt;
            nextParticles.push(p);
          }
        }
        particlesRef.current = nextParticles;
      }

      // 2. 深空底色与星云光晕
      const bgGrad = ctx.createRadialGradient(
        viewWidth * 0.45,
        viewHeight * 0.45,
        24,
        viewWidth * 0.5,
        viewHeight * 0.5,
        Math.max(viewWidth, viewHeight) * 0.8
      );
      bgGrad.addColorStop(0, '#0E1B3E');
      bgGrad.addColorStop(0.55, '#070E24');
      bgGrad.addColorStop(1, '#040814');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      const nebulaGrad = ctx.createLinearGradient(0, viewHeight * 0.8, viewWidth, viewHeight * 0.1);
      nebulaGrad.addColorStop(0, 'rgba(56, 189, 248, 0.05)');
      nebulaGrad.addColorStop(0.5, 'rgba(139, 92, 246, 0.08)');
      nebulaGrad.addColorStop(1, 'rgba(251, 113, 133, 0.05)');
      ctx.fillStyle = nebulaGrad;
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      // 3. 背景星野
      for (const star of BG_STARS) {
        const twinkle =
          paused || reduceMotion ? 1 : 0.6 + 0.4 * Math.sin(timeSec * 1.9 + star.phase);
        ctx.globalAlpha = star.alpha * twinkle;
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(star.nx * viewWidth, star.ny * viewHeight, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 4. 绘制航天四大区域全景地貌与任务轨迹
      drawPanoramaZones(ctx, toScreen, unitScale, timeSec, reduceMotion || paused);

      // 5. 计算屏幕坐标字典
      const screenMap = new Map<string, { sx: number; sy: number }>();
      for (const item of currentEquips) {
        screenMap.set(item.id, toScreen(item.position.x, item.position.y));
      }
      screenMapRef.current = screenMap;

      // 6. 绘制 8 大航天装备图标及选中光环
      const exp = expRuntimeRef.current;
      let activeExpId: string | null = null;
      let expElapsedSec = 0;
      if (exp.id) {
        const elapsedMs = now - exp.startedAt;
        if (elapsedMs < EXPERIMENT_DURATION_MS) {
          activeExpId = exp.id;
          expElapsedSec = elapsedMs / 1000;
        } else {
          exp.id = null;
        }
      }

      const spriteScale = unitScale / 220;
      for (const item of currentEquips) {
        const pos = screenMap.get(item.id);
        if (!pos) continue;
        drawEquipmentSprite(
          ctx,
          item,
          pos.sx,
          pos.sy,
          spriteScale,
          timeSec,
          item.id === currentSelected,
          item.id === currentHovered,
          activeExpId === item.experiment.id ? activeExpId : null,
          expElapsedSec,
          reduceMotion || paused
        );
      }

      // 7. 绘制动手实验动态效果（含倒数 3-2-1 点火发射！）
      if (activeExpId) {
        drawEquipmentExperimentEffect(
          ctx,
          activeExpId,
          expElapsedSec,
          screenMap,
          toScreen,
          unitScale,
          viewWidth,
          viewHeight,
          reduceMotion
        );
      }

      // 8. 绘制寻宝答对/答错粒子特效
      for (const p of particlesRef.current) {
        const pos = toScreen(p.wx, p.wy);
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        if (p.star) {
          drawFourPointStar(ctx, pos.sx, pos.sy, p.size, p.color, alpha);
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(pos.sx, pos.sy, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, []);

  const hitTestEquipment = useCallback((clientX: number, clientY: number): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;

    let bestId: string | null = null;
    let bestDist = HIT_RADIUS_PX;
    screenMapRef.current.forEach((pos, id) => {
      const dist = Math.hypot(pos.sx - px, pos.sy - py);
      if (dist <= bestDist) {
        bestDist = dist;
        bestId = id;
      }
    });
    return bestId;
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 忽略部分测试环境下的指针捕获异常
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) {
      const hit = hitTestEquipment(e.clientX, e.clientY);
      if (hit !== hoveredId) {
        setHoveredId(hit);
      }
      return;
    }

    const totalDist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    if (totalDist > 6) {
      drag.moved = true;
    }

    if (drag.moved && containerRef.current) {
      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      const rect = containerRef.current.getBoundingClientRect();
      const cam = cameraRef.current;
      const unitScale = Math.min(rect.width / 2.15, rect.height / 1.48) * cam.zoom;
      if (unitScale > 0) {
        cam.x -= dx / unitScale;
        cam.y -= dy / unitScale;
        cam.targetX = cam.x;
        cam.targetY = cam.y;
      }
    }
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId === e.pointerId) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
      const wasMoved = drag.moved;
      drag.active = false;
      drag.pointerId = null;
      if (!wasMoved && e.type === 'pointerup') {
        const hitId = hitTestEquipment(e.clientX, e.clientY);
        if (hitId) {
          onSelectEquipment(hitId);
        }
      }
    }
  };

  // 窄屏下实验按钮在画布下方，立即展示结果，避免错过倒计时。
  useEffect(() => {
    if (experimentTriggerTick) containerRef.current?.scrollIntoView({ block: 'nearest' });
  }, [experimentTriggerTick]);

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const cam = cameraRef.current;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    cam.targetZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, cam.targetZoom * factor));
  };

  const handleZoomBy = (multiplier: number) => {
    const cam = cameraRef.current;
    cam.targetZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, cam.targetZoom * multiplier));
    audioService.playSfx('tap');
  };

  const handleResetOverview = () => {
    const cam = cameraRef.current;
    cam.targetX = 0;
    cam.targetY = 0;
    cam.targetZoom = 1;
    audioService.playSfx('tap');
  };

  const handleToolbarLaunchClick = () => {
    if (onIgniteLaunch) {
      onIgniteLaunch();
      return;
    }
    // 独立使用画布时的兜底发射特效与音效
    expRuntimeRef.current = {
      id: 'launch-blast',
      startedAt: performance.now(),
    };
    cameraRef.current.targetX = -0.25;
    cameraRef.current.targetY = 0;
    cameraRef.current.targetZoom = 1.12;
    audioService.playSfx('countdown');
    if (localSfxTimerRef.current !== null) {
      window.clearTimeout(localSfxTimerRef.current);
    }
    localSfxTimerRef.current = window.setTimeout(() => {
      audioService.playSfx('rocket');
      localSfxTimerRef.current = null;
    }, 680);
  };

  return (
    <div className="rocket-canvas-card">
      <div className="rocket-canvas-toolbar" role="toolbar" aria-label="航天全景控制台">
        {!isQuizMode && (
          <button
            type="button"
            className="rocket-ignite-btn"
            onClick={handleToolbarLaunchClick}
          >
            🔥 3-2-1 点火发射！
          </button>
        )}

        <div className="rocket-toolbar-controls">
          <button
            type="button"
            className="rocket-tool-btn"
            aria-pressed={isPaused}
            onClick={onTogglePause}
          >
            {isPaused ? '▶ 继续' : '⏸ 暂停'}
          </button>
          <button
            type="button"
            className="rocket-tool-btn"
            aria-label="放大航天任务图"
            onClick={() => handleZoomBy(1.22)}
          >
            🔍 放大
          </button>
          <button
            type="button"
            className="rocket-tool-btn"
            aria-label="缩小航天任务图"
            onClick={() => handleZoomBy(0.82)}
          >
            🔭 缩小
          </button>
          <button
            type="button"
            className="rocket-tool-btn"
            onClick={handleResetOverview}
          >
            🌍 看全景
          </button>
        </div>
      </div>

      <div ref={containerRef} className="rocket-canvas-stage" data-testid="rocket-canvas-stage">
        <canvas
          ref={canvasRef}
          className={`rocket-canvas${hoveredId ? ' is-hover-equip' : ''}`}
          aria-label="航天火箭探险全景画布，可以点击 8 大航天装备或拖动查看"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => setHoveredId(null)}
          onWheel={handleWheel}
        />

        {!isQuizMode && activeExperiment && (
          <div className="rocket-canvas-overlay-tip is-experiment" role="status">
            ✨ {activeExperiment.activeHint}
          </div>
        )}
      </div>
    </div>
  );
}
