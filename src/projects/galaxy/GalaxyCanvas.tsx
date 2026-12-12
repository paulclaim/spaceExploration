import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { GalaxyLandmark, ScaleStep } from '../../types/space';

export interface GalaxyCanvasProps {
  landmarks: GalaxyLandmark[];
  selectedLandmarkId: string;
  activeScaleStep: ScaleStep;
  scaleSelectionCount: number;
  isPaused: boolean;
  onTogglePause: () => void;
  activeExperimentId: string | null;
  experimentTriggerTick: number;
  onSelectLandmark: (landmarkId: string) => void;
  onPlayPulseTick?: () => void;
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

interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
  followId: string | null;
}

interface ExperimentRuntime {
  id: string | null;
  startedAt: number;
  lastPulseCycle: number;
}

interface QuizBurstParticle {
  targetId: string;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: 'circle' | 'star';
  spin: number;
}

interface QuizShockwave {
  targetId: string;
  life: number;
  maxLife: number;
  maxRadius: number;
  color: string;
}

interface QuizStaticRing {
  targetId: string;
  correct: boolean;
  startedAt: number;
  durationMs: number;
}

function drawQuizStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  rotation: number,
  color: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outerR : outerR * 0.36;
    const a = (i * Math.PI) / 4;
    if (i === 0) {
      ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    } else {
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

const HIT_RADIUS_PX = 28;
const EXPERIMENT_DURATION_MS = 6500;
const MIN_ZOOM = 0.65;
const MAX_ZOOM = 3.8;

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createBackgroundStars(count: number): BgStar[] {
  const rand = createMulberry32(20260405);
  const colors = ['#F4F7FF', '#BAE6FD', '#FEF08A', '#FED7AA', '#E9D5FF'];
  const list: BgStar[] = [];
  for (let i = 0; i < count; i += 1) {
    list.push({
      nx: rand(),
      ny: rand(),
      size: 0.6 + rand() * 1.6,
      alpha: 0.25 + rand() * 0.65,
      phase: rand() * Math.PI * 2,
      color: colors[Math.floor(rand() * colors.length)],
    });
  }
  return list;
}

function createMilkyWayOffscreen(size: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }

  const cx = size / 2;
  const cy = size / 2;
  const diskRadius = size * 0.45;
  const rand = createMulberry32(778899);

  // 外围柔和光晕底色
  const outerHalo = ctx.createRadialGradient(
    cx,
    cy,
    diskRadius * 0.04,
    cx,
    cy,
    diskRadius
  );
  outerHalo.addColorStop(0, 'rgba(255, 226, 158, 0.34)');
  outerHalo.addColorStop(0.18, 'rgba(186, 214, 255, 0.16)');
  outerHalo.addColorStop(0.48, 'rgba(56, 189, 248, 0.07)');
  outerHalo.addColorStop(1, 'rgba(6, 11, 25, 0)');
  ctx.fillStyle = outerHalo;
  ctx.beginPath();
  ctx.arc(cx, cy, diskRadius, 0, Math.PI * 2);
  ctx.fill();

  // 4 条对数螺线旋臂软云带 + 1 条猎户座本地支臂
  const armCount = 4;
  const spiralTwist = 2.65;
  for (let arm = 0; arm < armCount; arm += 1) {
    const baseAngle = (arm * Math.PI * 2) / armCount;
    for (let s = 0; s < 38; s += 1) {
      const t = 0.08 + (s / 38) * 0.84;
      const r = t * diskRadius * 0.92;
      const angle = baseAngle + Math.log(1 + t * 5.2) * spiralTwist;
      const px = cx + Math.cos(angle) * r;
      const py = cy + Math.sin(angle) * r;
      const blobR = diskRadius * (0.06 + (1 - t) * 0.04);
      const grad = ctx.createRadialGradient(px, py, 0, px, py, blobR);
      if (s % 5 === 2 && t > 0.25) {
        grad.addColorStop(0, 'rgba(244, 114, 182, 0.09)');
        grad.addColorStop(1, 'rgba(244, 114, 182, 0)');
      } else {
        grad.addColorStop(0, 'rgba(96, 165, 250, 0.1)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, blobR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 猎户座本地支臂星桥，穿过太阳系坐标 (-0.44, 0.44)
  const orionBaseAngle = Math.atan2(0.44, -0.44);
  for (let s = 0; s < 16; s += 1) {
    const offsetT = (s - 7) / 16;
    const t = 0.64 + offsetT * 0.22;
    const r = t * diskRadius * 0.88;
    const angle = orionBaseAngle + offsetT * 0.42;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    const blobR = diskRadius * 0.055;
    const grad = ctx.createRadialGradient(px, py, 0, px, py, blobR);
    grad.addColorStop(0, 'rgba(255, 198, 92, 0.085)');
    grad.addColorStop(1, 'rgba(255, 198, 92, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, blobR, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3200 颗分色温恒星粒子
  const starPaletteCore = ['#FFFBEB', '#FDE68A', '#FDBA74', '#FEF08A'];
  const starPaletteArm = ['#E0F2FE', '#BAE6FD', '#38BDF8', '#F4F7FF', '#FBCFE8'];
  const starPaletteOuter = ['#F4F7FF', '#FEF08A', '#FDA4AF', '#CBD5E1'];

  for (let i = 0; i < 3200; i += 1) {
    let x = 0;
    let y = 0;
    let color = '#F4F7FF';
    let radiusPx = 1;
    let alpha = 0.7;

    if (i < 650) {
      // 棒状银心核球
      const rNorm = Math.pow(rand(), 1.65) * 0.24;
      const angle = rand() * Math.PI * 2;
      const barStretch = 1.42;
      const bx = Math.cos(angle) * rNorm * barStretch;
      const by = Math.sin(angle) * rNorm * 0.72;
      const barRot = -0.38;
      x = cx + (bx * Math.cos(barRot) - by * Math.sin(barRot)) * diskRadius;
      y = cy + (bx * Math.sin(barRot) + by * Math.cos(barRot)) * diskRadius;
      color = starPaletteCore[Math.floor(rand() * starPaletteCore.length)];
      radiusPx = 0.7 + rand() * 1.45;
      alpha = 0.45 + rand() * 0.55;
    } else if (i < 2750) {
      // 对数螺线 4 大旋臂粒子
      const arm = i % armCount;
      const baseAngle = (arm * Math.PI * 2) / armCount;
      const t = 0.07 + Math.pow(rand(), 0.88) * 0.89;
      const spread = (rand() + rand() - 1) * (0.28 + t * 0.26);
      const radialNoise = (rand() - 0.5) * 0.05;
      const r = Math.max(0.05, t + radialNoise) * diskRadius * 0.94;
      const angle = baseAngle + Math.log(1 + t * 5.2) * spiralTwist + spread;
      x = cx + Math.cos(angle) * r;
      y = cy + Math.sin(angle) * r;
      color =
        t < 0.28
          ? starPaletteCore[Math.floor(rand() * starPaletteCore.length)]
          : starPaletteArm[Math.floor(rand() * starPaletteArm.length)];
      radiusPx = 0.55 + rand() * 1.55;
      alpha = (0.35 + rand() * 0.65) * (1 - t * 0.22);
    } else {
      // 外晕与猎户座支臂点缀
      const useOrion = rand() < 0.35;
      if (useOrion) {
        const offsetT = (rand() - 0.5) * 0.52;
        const t = 0.64 + offsetT * 0.28;
        const r = t * diskRadius * 0.88 + (rand() - 0.5) * diskRadius * 0.04;
        const angle = orionBaseAngle + offsetT * 0.55 + (rand() - 0.5) * 0.14;
        x = cx + Math.cos(angle) * r;
        y = cy + Math.sin(angle) * r;
      } else {
        const r = (0.22 + Math.pow(rand(), 0.75) * 0.78) * diskRadius;
        const angle = rand() * Math.PI * 2;
        x = cx + Math.cos(angle) * r;
        y = cy + Math.sin(angle) * r;
      }
      color = starPaletteOuter[Math.floor(rand() * starPaletteOuter.length)];
      radiusPx = 0.5 + rand() * 1.25;
      alpha = 0.22 + rand() * 0.45;
    }

    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radiusPx, 0, Math.PI * 2);
    ctx.fill();
  }

  // 银心明亮中心辉光
  ctx.globalAlpha = 1;
  const coreGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, diskRadius * 0.18);
  coreGlow.addColorStop(0, 'rgba(255, 248, 220, 0.78)');
  coreGlow.addColorStop(0.35, 'rgba(255, 200, 96, 0.42)');
  coreGlow.addColorStop(1, 'rgba(255, 183, 3, 0)');
  ctx.fillStyle = coreGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, diskRadius * 0.18, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

function getLandmarkWorldCoords(
  landmark: GalaxyLandmark,
  galaxyRotation: number
): { wx: number; wy: number } {
  if (landmark.id === 'black-hole' || landmark.id === 'andromeda') {
    return { wx: landmark.position.x, wy: landmark.position.y };
  }
  const cos = Math.cos(galaxyRotation);
  const sin = Math.sin(galaxyRotation);
  return {
    wx: landmark.position.x * cos - landmark.position.y * sin,
    wy: landmark.position.x * sin + landmark.position.y * cos,
  };
}

function drawAndromedaMini(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  unitScale: number,
  timeSec: number,
  isSelected: boolean
): void {
  const rx = Math.max(26, unitScale * 0.22);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(-0.48);
  ctx.scale(1, 0.48);

  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
  halo.addColorStop(0, 'rgba(224, 231, 255, 0.92)');
  halo.addColorStop(0.3, 'rgba(129, 140, 248, 0.56)');
  halo.addColorStop(0.7, 'rgba(99, 102, 241, 0.18)');
  halo.addColorStop(1, 'rgba(129, 140, 248, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();

  // 双旋臂微缩螺旋
  for (let arm = 0; arm < 2; arm += 1) {
    const base = arm * Math.PI + timeSec * 0.08;
    ctx.strokeStyle = isSelected
      ? 'rgba(199, 210, 254, 0.85)'
      : 'rgba(165, 180, 252, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let step = 0; step <= 20; step += 1) {
      const t = step / 20;
      const r = t * rx * 0.88;
      const a = base + t * 2.4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (step === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
  }

  ctx.fillStyle = '#EEF2FF';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(3, rx * 0.12), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSolarHomeMarker(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  timeSec: number,
  zoom: number,
  isSelected: boolean,
  reducedMotion: boolean
): void {
  const pulse = reducedMotion ? 0.5 : (Math.sin(timeSec * 3.1) + 1) * 0.5;
  const rInner = 14 + pulse * 3;
  const rOuter = 23 + pulse * 6;

  // 外圈呼吸光环
  ctx.save();
  ctx.strokeStyle = `rgba(255, 183, 3, ${0.42 + (1 - pulse) * 0.35})`;
  ctx.lineWidth = isSelected ? 2.6 : 1.8;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(sx, sy, rOuter, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 内圈暖金光环
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.92)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, rInner, 0, Math.PI * 2);
  ctx.stroke();

  // 太阳与地球微缩绕行，放大视角时显现细轨道
  const sunGlow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 10);
  sunGlow.addColorStop(0, '#FFFBEB');
  sunGlow.addColorStop(0.5, '#FFB703');
  sunGlow.addColorStop(1, 'rgba(255, 183, 3, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sx, sy, 10, 0, Math.PI * 2);
  ctx.fill();

  const orbitR = zoom > 1.7 ? Math.min(26, 9 * zoom) : 9;
  if (zoom > 1.65) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(sx, sy, orbitR, 0, Math.PI * 2);
    ctx.stroke();
  }
  const earthAngle = reducedMotion ? 0.8 : timeSec * 1.6;
  const ex = sx + Math.cos(earthAngle) * orbitR;
  const ey = sy + Math.sin(earthAngle) * orbitR;
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(ex, ey, zoom > 1.8 ? 4.2 : 3.2, 0, Math.PI * 2);
  ctx.fill();

  // 醒目「太阳系在这里」标志文字
  const tagText = '太阳系在这里';
  ctx.font = '700 13px "Nunito", "PingFang SC", sans-serif';
  const textWidth = ctx.measureText(tagText).width;
  const pillW = textWidth + 16;
  const pillH = 22;
  const pillX = sx - pillW / 2;
  const pillY = sy - rOuter - 28;

  ctx.fillStyle = 'rgba(13, 23, 48, 0.9)';
  ctx.strokeStyle = 'rgba(255, 183, 3, 0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(pillX, pillY, pillW, pillH, 11);
  } else {
    const r = 11;
    ctx.moveTo(pillX + r, pillY);
    ctx.lineTo(pillX + pillW - r, pillY);
    ctx.quadraticCurveTo(pillX + pillW, pillY, pillX + pillW, pillY + r);
    ctx.lineTo(pillX + pillW, pillY + pillH - r);
    ctx.quadraticCurveTo(
      pillX + pillW,
      pillY + pillH,
      pillX + pillW - r,
      pillY + pillH
    );
    ctx.lineTo(pillX + r, pillY + pillH);
    ctx.quadraticCurveTo(pillX, pillY + pillH, pillX, pillY + pillH - r);
    ctx.lineTo(pillX, pillY + r);
    ctx.quadraticCurveTo(pillX, pillY, pillX + r, pillY);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFE08A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, sx, pillY + pillH / 2 + 0.5);
  ctx.restore();
}

function drawLandmarkIcon(
  ctx: CanvasRenderingContext2D,
  landmark: GalaxyLandmark,
  sx: number,
  sy: number,
  timeSec: number,
  zoom: number,
  isSelected: boolean,
  isHovered: boolean,
  reducedMotion: boolean
): void {
  if (landmark.id === 'orion-arm') {
    drawSolarHomeMarker(ctx, sx, sy, timeSec, zoom, isSelected, reducedMotion);
  } else if (landmark.id === 'andromeda') {
    const unitScale = Math.min(ctx.canvas.clientWidth, ctx.canvas.clientHeight) * 0.42 * zoom;
    drawAndromedaMini(ctx, sx, sy, unitScale, timeSec, isSelected);
  } else if (landmark.id === 'black-hole') {
    const spin = reducedMotion ? 0 : timeSec * 1.4;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(spin);
    const ringGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, 21);
    ringGrad.addColorStop(0, 'rgba(6, 11, 25, 1)');
    ringGrad.addColorStop(0.45, 'rgba(255, 183, 3, 0.95)');
    ringGrad.addColorStop(0.72, 'rgba(168, 85, 247, 0.78)');
    ringGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 13, 0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#03060F';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (landmark.id === 'nebula') {
    ctx.save();
    ctx.translate(sx, sy);
    const clouds = [
      { ox: -5, oy: -3, r: 13, c: 'rgba(244, 114, 182, 0.58)' },
      { ox: 6, oy: 2, r: 12, c: 'rgba(56, 189, 248, 0.52)' },
      { ox: 0, oy: 5, r: 10, c: 'rgba(192, 132, 252, 0.54)' },
    ];
    for (const cloud of clouds) {
      ctx.fillStyle = cloud.c;
      ctx.beginPath();
      ctx.arc(cloud.ox, cloud.oy, cloud.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(-2, 0, 2.2, 0, Math.PI * 2);
    ctx.arc(4, -2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (landmark.id === 'star-cluster') {
    ctx.save();
    ctx.translate(sx, sy);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 17);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
    glow.addColorStop(0.55, 'rgba(253, 224, 71, 0.36)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 16; i += 1) {
      const a = (i * Math.PI * 2) / 16 + 0.3;
      const dist = 3 + (i % 4) * 3.1;
      ctx.fillStyle = i % 2 === 0 ? '#FEF9C3' : '#FDE047';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (landmark.id === 'supernova') {
    ctx.save();
    ctx.translate(sx, sy);
    const flare = ctx.createRadialGradient(0, 0, 0, 0, 0, 17);
    flare.addColorStop(0, '#FFF1F2');
    flare.addColorStop(0.42, 'rgba(251, 113, 133, 0.85)');
    flare.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = flare;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 228, 230, 0.9)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3 + (reducedMotion ? 0 : timeSec * 0.4);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
      ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.stroke();
    }
    ctx.restore();
  } else if (landmark.id === 'pulsar') {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(reducedMotion ? 0.5 : timeSec * 2.4);
    ctx.fillStyle = 'rgba(45, 212, 191, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-22, -5);
    ctx.lineTo(-22, 5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(22, -5);
    ctx.lineTo(22, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#CCFBF1';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // spiral-arms 等标准亮蓝光环节点
    ctx.save();
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 16);
    glow.addColorStop(0, '#E0F2FE');
    glow.addColorStop(0.5, landmark.glowColor);
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 选中态或悬停态圆环高亮
  if (isSelected || isHovered) {
    ctx.save();
    ctx.strokeStyle = isSelected ? '#FFFFFF' : 'rgba(244, 247, 255, 0.72)';
    ctx.lineWidth = isSelected ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, isSelected ? 24 : 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 地标中文短标签
  ctx.save();
  ctx.font = isSelected
    ? '700 14px "Nunito", "PingFang SC", sans-serif'
    : '600 13px "Nunito", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const label = landmark.term.zh;
  const labelY = sy + (landmark.id === 'orion-arm' ? 28 : 22);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(6, 11, 25, 0.92)';
  ctx.strokeText(label, sx, labelY);
  ctx.fillStyle = isSelected ? '#FFFFFF' : '#E2ECFF';
  ctx.fillText(label, sx, labelY);
  ctx.restore();
}

function drawExperimentEffect(
  ctx: CanvasRenderingContext2D,
  experimentId: string,
  elapsedSec: number,
  landmarksScreen: Map<string, { sx: number; sy: number }>,
  centerScreen: { sx: number; sy: number },
  unitScale: number,
  galaxyRotation: number
): void {
  const progress = Math.min(1, elapsedSec / (EXPERIMENT_DURATION_MS / 1000));
  const fade = progress > 0.8 ? (1 - progress) / 0.2 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, fade);

  if (experimentId === 'blackhole-bend') {
    const pos = landmarksScreen.get('black-hole');
    if (pos) {
      const rayColors = [
        '#FF6B6B',
        '#FFD166',
        '#06D6A0',
        '#38BDF8',
        '#C084FC',
        '#F472B6',
        '#FDE047',
        '#60A5FA',
      ];
      for (let i = 0; i < rayColors.length; i += 1) {
        const startAngle = (i * Math.PI * 2) / rayColors.length + elapsedSec * 0.45;
        ctx.strokeStyle = rayColors[i];
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        const maxSteps = 26;
        for (let s = 0; s <= maxSteps; s += 1) {
          const u = s / maxSteps;
          const phase = (elapsedSec * 0.75 + u) % 1;
          const r = 92 * (1 - phase * 0.84);
          const bend = startAngle + Math.pow(phase, 1.55) * 4.2;
          const px = pos.sx + Math.cos(bend) * r;
          const py = pos.sy + Math.sin(bend) * r;
          if (s === 0) {
            ctx.moveTo(px, py);
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      }
    }
  } else if (experimentId === 'home-beacon') {
    const pos = landmarksScreen.get('orion-arm');
    if (pos) {
      for (let w = 0; w < 3; w += 1) {
        const wave = (elapsedSec * 0.85 + w * 0.33) % 1;
        const r = 18 + wave * 82;
        ctx.strokeStyle = `rgba(255, 183, 3, ${(1 - wave) * 0.9})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pos.sx, pos.sy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (experimentId === 'nebula-birth') {
    const pos = landmarksScreen.get('nebula');
    if (pos) {
      const cycle = elapsedSec % 2.2;
      const gather = Math.min(1, cycle / 1.1);
      const particles = 14;
      for (let i = 0; i < particles; i += 1) {
        const a = (i * Math.PI * 2) / particles + elapsedSec * 2.1;
        const dist = cycle < 1.1 ? (1 - gather) * 65 + 6 : (cycle - 1.1) * 52;
        const px = pos.sx + Math.cos(a) * dist;
        const py = pos.sy + Math.sin(a) * dist;
        ctx.fillStyle = i % 2 === 0 ? '#F472B6' : '#38BDF8';
        ctx.beginPath();
        ctx.arc(px, py, cycle < 1.1 ? 4.2 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (cycle >= 0.95) {
        const flashR = 8 + Math.sin((cycle - 0.95) * 6) * 8;
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.arc(pos.sx, pos.sy, Math.max(4, flashR), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (experimentId === 'spiral-wave') {
    const waveT = (elapsedSec * 0.55) % 1;
    const armCount = 4;
    for (let arm = 0; arm < armCount; arm += 1) {
      const base = (arm * Math.PI * 2) / armCount + galaxyRotation;
      for (let k = 0; k < 6; k += 1) {
        const t = Math.max(0.06, Math.min(0.92, waveT - k * 0.04));
        const r = t * unitScale * 0.85;
        const a = base + Math.log(1 + t * 5.2) * 2.65;
        const px = centerScreen.sx + Math.cos(a) * r;
        const py = centerScreen.sy + Math.sin(a) * r;
        ctx.fillStyle = `rgba(56, 189, 248, ${0.95 - k * 0.14})`;
        ctx.beginPath();
        ctx.arc(px, py, 6.5 - k * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (experimentId === 'cluster-bloom') {
    const pos = landmarksScreen.get('star-cluster');
    if (pos) {
      for (let i = 0; i < 24; i += 1) {
        const a = (i * Math.PI * 2) / 24 + elapsedSec * 0.7;
        const wave = 16 + Math.sin(elapsedSec * 4 + i) * 14 + (elapsedSec % 2) * 18;
        const px = pos.sx + Math.cos(a) * wave;
        const py = pos.sy + Math.sin(a) * wave;
        ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FDE047';
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (experimentId === 'supernova-boom') {
    const pos = landmarksScreen.get('supernova');
    if (pos) {
      const cycle = (elapsedSec * 0.75) % 1;
      const ringColors = ['#FB7185', '#FFB703', '#38BDF8'];
      ringColors.forEach((col, idx) => {
        const r = Math.max(4, (cycle - idx * 0.12) * 110);
        if (r > 4) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(pos.sx, pos.sy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
      for (let i = 0; i < 16; i += 1) {
        const a = (i * Math.PI * 2) / 16;
        const dist = cycle * 95;
        ctx.fillStyle = ringColors[i % ringColors.length];
        ctx.beginPath();
        ctx.arc(
          pos.sx + Math.cos(a) * dist,
          pos.sy + Math.sin(a) * dist,
          3.4,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
  } else if (experimentId === 'pulsar-beam') {
    const pos = landmarksScreen.get('pulsar');
    if (pos) {
      const angle = elapsedSec * 6.4;
      ctx.save();
      ctx.translate(pos.sx, pos.sy);
      ctx.rotate(angle);
      const beamGrad = ctx.createLinearGradient(-115, 0, 115, 0);
      beamGrad.addColorStop(0, 'rgba(45, 212, 191, 0)');
      beamGrad.addColorStop(0.5, 'rgba(204, 251, 241, 0.95)');
      beamGrad.addColorStop(1, 'rgba(45, 212, 191, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-115, -18);
      ctx.lineTo(-115, 18);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(115, -18);
      ctx.lineTo(115, 18);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (experimentId === 'andromeda-signal') {
    const from = landmarksScreen.get('orion-arm') ?? centerScreen;
    const to = landmarksScreen.get('andromeda');
    if (to) {
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(from.sx, from.sy);
      ctx.lineTo(to.sx, to.sy);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < 4; i += 1) {
        const u = (elapsedSec * 0.7 + i * 0.25) % 1;
        const px = from.sx + (to.sx - from.sx) * u;
        const py = from.sy + (to.sy - from.sy) * u;
        ctx.fillStyle = '#C7D2FE';
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      const echoR = 26 + ((elapsedSec * 28) % 36);
      ctx.strokeStyle = 'rgba(165, 180, 252, 0.8)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(to.sx, to.sy, echoR, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

const BG_STARS = createBackgroundStars(240);

export function GalaxyCanvas({
  landmarks,
  selectedLandmarkId,
  activeScaleStep,
  scaleSelectionCount,
  isPaused,
  onTogglePause,
  activeExperimentId,
  experimentTriggerTick,
  onSelectLandmark,
  onPlayPulseTick,
  quizFeedback = null,
  isQuizMode = false,
}: GalaxyCanvasProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  const rotationRef = useRef<number>(0);
  const screenMapRef = useRef<Map<string, { sx: number; sy: number }>>(new Map());
  const burstParticlesRef = useRef<QuizBurstParticle[]>([]);
  const shockwavesRef = useRef<QuizShockwave[]>([]);
  const feedbackRingRef = useRef<QuizStaticRing | null>(null);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const cameraRef = useRef<CameraState>({
    x: 0,
    y: 0,
    zoom: activeScaleStep.cameraZoom,
    targetX: 0,
    targetY: 0,
    targetZoom: activeScaleStep.cameraZoom,
    followId: activeScaleStep.focusTargetId ?? null,
  });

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

  const expRuntimeRef = useRef<ExperimentRuntime>({
    id: null,
    startedAt: 0,
    lastPulseCycle: -1,
  });

  const propsRef = useRef({
    landmarks,
    selectedLandmarkId,
    isPaused,
    hoveredId,
    reducedMotion,
    onPlayPulseTick,
  });
  propsRef.current = {
    landmarks,
    selectedLandmarkId,
    isPaused,
    hoveredId,
    reducedMotion,
    onPlayPulseTick,
  };

  // 监测 prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  // 当选中地标变化时柔和跟进视角
  useEffect(() => {
    const cam = cameraRef.current;
    if (selectedLandmarkId) {
      cam.followId = selectedLandmarkId;
      if (selectedLandmarkId !== 'orion-arm' && cam.targetZoom > 1.75) {
        cam.targetZoom = 1.25;
      }
    }
  }, [selectedLandmarkId]);

  // 重新点选同一尺度也要应用预设。尺度和地标同时变化时，以尺度预设为准。
  useEffect(() => {
    const cam = cameraRef.current;
    cam.targetZoom = activeScaleStep.cameraZoom;
    cam.followId = activeScaleStep.focusTargetId ?? null;
    if (!cam.followId) {
      cam.targetX = 0;
      cam.targetY = 0;
    }
  }, [activeScaleStep, scaleSelectionCount]);

  // 同步触发实验动画时钟
  useEffect(() => {
    if (activeExperimentId && experimentTriggerTick > 0) {
      expRuntimeRef.current = {
        id: activeExperimentId,
        startedAt: performance.now(),
        lastPulseCycle: -1,
      };
    } else if (!activeExperimentId) {
      expRuntimeRef.current.id = null;
    }
  }, [activeExperimentId, experimentTriggerTick]);

  // 响应寻宝答对/答错星星粒子爆发特效（尊重 reducedMotion）
  useEffect(() => {
    burstParticlesRef.current = [];
    shockwavesRef.current = [];
    feedbackRingRef.current = null;
    if (!isQuizMode || !quizFeedback) return;

    const stage = containerRef.current;
    const landmark = landmarks.find((item) => item.id === quizFeedback.targetId);
    const point = screenMapRef.current.get(quizFeedback.targetId);
    const margin = 36;
    if (stage && landmark && point &&
      (point.sx < margin || point.sx > stage.clientWidth - margin ||
       point.sy < margin || point.sy > stage.clientHeight - margin)) {
      // 从选项作答时，先让画布外的地标进入视野，再播放反馈。
      const { wx, wy } = getLandmarkWorldCoords(landmark, rotationRef.current);
      const cam = cameraRef.current;
      cam.x = cam.targetX = wx;
      cam.y = cam.targetY = wy;
      cam.followId = landmark.id;
    }

    if (reducedMotionRef.current) {
      feedbackRingRef.current = {
        targetId: quizFeedback.targetId,
        correct: quizFeedback.correct,
        startedAt: performance.now(),
        durationMs: quizFeedback.correct ? 1400 : 900,
      };
      return;
    }

    const isCorrect = quizFeedback.correct;
    const colors = isCorrect
      ? ['#FFB703', '#38BDF8', '#34D399', '#FDE047', '#F472B6']
      : ['#FB7185', '#FBBF24'];
    const count = isCorrect ? 36 : 12;

    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const speed = isCorrect ? 42 + Math.random() * 96 : 24 + Math.random() * 38;
      burstParticlesRef.current.push({
        targetId: quizFeedback.targetId,
        ox: 0,
        oy: 0,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: isCorrect ? 0.95 + Math.random() * 0.65 : 0.55 + Math.random() * 0.3,
        size: isCorrect ? 4.8 + Math.random() * 4.2 : 3.4 + Math.random() * 1.4,
        color: colors[i % colors.length],
        shape: isCorrect ? (i % 3 === 0 ? 'circle' : 'star') : 'circle',
        spin: (Math.random() - 0.5) * 4,
      });
    }

    if (isCorrect) {
      shockwavesRef.current.push(
        {
          targetId: quizFeedback.targetId,
          life: 0,
          maxLife: 0.75,
          maxRadius: 68,
          color: '#34D399',
        },
        {
          targetId: quizFeedback.targetId,
          life: 0,
          maxLife: 0.95,
          maxRadius: 92,
          color: '#FFB703',
        }
      );
    }
  }, [isQuizMode, landmarks, quizFeedback]);

  // 预生成离屏高清银河盘面并建立主动画循环
  useEffect(() => {
    if (!offscreenRef.current) {
      offscreenRef.current = createMilkyWayOffscreen(1400);
    }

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
    let viewHeight = container.clientHeight || 500;

    const syncSize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) {
        return;
      }
      viewWidth = w;
      viewHeight = h;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncSize)
        : null;
    observer?.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const timeSec = now / 1000;

      const {
        landmarks: currentLandmarks,
        selectedLandmarkId: currentSelected,
        isPaused: paused,
        hoveredId: currentHovered,
        reducedMotion: reduceMotion,
        onPlayPulseTick: tickCallback,
      } = propsRef.current;

      if (!paused && !reduceMotion) {
        rotationRef.current += dt * 0.045;
      }

      const cam = cameraRef.current;
      if (cam.followId) {
        const targetLm = currentLandmarks.find((item) => item.id === cam.followId);
        if (targetLm) {
          const { wx, wy } = getLandmarkWorldCoords(targetLm, rotationRef.current);
          cam.targetX = wx;
          cam.targetY = wy;
        }
      }

      const lerpFactor = reduceMotion ? 1 : 1 - Math.exp(-dt * 6.5);
      cam.x += (cam.targetX - cam.x) * lerpFactor;
      cam.y += (cam.targetY - cam.y) * lerpFactor;
      cam.zoom += (cam.targetZoom - cam.zoom) * lerpFactor;

      const unitScale = Math.min(viewWidth, viewHeight) * 0.42 * cam.zoom;
      const toScreen = (wx: number, wy: number) => ({
        sx: viewWidth / 2 + (wx - cam.x) * unitScale,
        sy: viewHeight / 2 + (wy - cam.y) * unitScale,
      });

      // 1. 深空底色渐变
      const bgGrad = ctx.createRadialGradient(
        viewWidth * 0.5,
        viewHeight * 0.48,
        20,
        viewWidth * 0.5,
        viewHeight * 0.5,
        Math.max(viewWidth, viewHeight) * 0.78
      );
      bgGrad.addColorStop(0, '#0D1736');
      bgGrad.addColorStop(0.55, '#080F24');
      bgGrad.addColorStop(1, '#050914');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      // 2. 远方背景星野
      for (const star of BG_STARS) {
        const twinkle = reduceMotion
          ? 1
          : 0.65 + 0.35 * Math.sin(timeSec * 1.8 + star.phase);
        ctx.globalAlpha = star.alpha * twinkle;
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(star.nx * viewWidth, star.ny * viewHeight, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 3. 离屏银河盘面贴图并跟随自转
      const centerScreen = toScreen(0, 0);
      if (offscreenRef.current) {
        const drawSize = unitScale * 2.24;
        ctx.save();
        ctx.translate(centerScreen.sx, centerScreen.sy);
        ctx.rotate(rotationRef.current);
        ctx.drawImage(
          offscreenRef.current,
          -drawSize / 2,
          -drawSize / 2,
          drawSize,
          drawSize
        );
        ctx.restore();
      }

      // 4. 映射所有地标屏幕坐标并缓存命中测试字典
      const screenMap = new Map<string, { sx: number; sy: number }>();
      for (const landmark of currentLandmarks) {
        const { wx, wy } = getLandmarkWorldCoords(landmark, rotationRef.current);
        screenMap.set(landmark.id, toScreen(wx, wy));
      }
      screenMapRef.current = screenMap;

      // 5. 绘制动手实验动态特效
      const exp = expRuntimeRef.current;
      if (exp.id) {
        const elapsedMs = now - exp.startedAt;
        if (elapsedMs < EXPERIMENT_DURATION_MS) {
          drawExperimentEffect(
            ctx,
            exp.id,
            elapsedMs / 1000,
            screenMap,
            centerScreen,
            unitScale,
            rotationRef.current
          );
          if (exp.id === 'pulsar-beam' && tickCallback) {
            const cycle = Math.floor(elapsedMs / 480);
            if (cycle !== exp.lastPulseCycle) {
              exp.lastPulseCycle = cycle;
              tickCallback();
            }
          }
        } else {
          exp.id = null;
        }
      }

      // 6. 绘制 8 大奇观图标、太阳系位置灯塔与文本标签
      for (const landmark of currentLandmarks) {
        const pos = screenMap.get(landmark.id);
        if (!pos) {
          continue;
        }
        drawLandmarkIcon(
          ctx,
          landmark,
          pos.sx,
          pos.sy,
          timeSec,
          cam.zoom,
          landmark.id === currentSelected,
          landmark.id === currentHovered,
          reduceMotion
        );
      }

      // 7. 绘制寻宝答对/答错星星粒子爆发特效或减弱动效静态提示环
      if (reduceMotion) {
        burstParticlesRef.current = [];
        shockwavesRef.current = [];
        const ring = feedbackRingRef.current;
        if (ring) {
          if (now - ring.startedAt < ring.durationMs) {
            const origin = screenMap.get(ring.targetId) ?? centerScreen;
            ctx.save();
            ctx.strokeStyle = ring.correct ? '#34D399' : '#FB7185';
            ctx.lineWidth = 3;
            ctx.globalAlpha = 0.88;
            ctx.beginPath();
            ctx.arc(origin.sx, origin.sy, ring.correct ? 32 : 28, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          } else {
            feedbackRingRef.current = null;
          }
        }
      } else {
        if (shockwavesRef.current.length > 0) {
          const activeWaves: QuizShockwave[] = [];
          for (const wave of shockwavesRef.current) {
            wave.life += dt;
            if (wave.life < wave.maxLife) {
              const progress = wave.life / wave.maxLife;
              const origin = screenMap.get(wave.targetId) ?? centerScreen;
              ctx.save();
              ctx.globalAlpha = Math.max(0, 1 - progress) * 0.85;
              ctx.strokeStyle = wave.color;
              ctx.lineWidth = 2.6 * (1 - progress * 0.5);
              ctx.beginPath();
              ctx.arc(origin.sx, origin.sy, 16 + progress * wave.maxRadius, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
              activeWaves.push(wave);
            }
          }
          shockwavesRef.current = activeWaves;
        }

        if (burstParticlesRef.current.length > 0) {
          const activeParticles: QuizBurstParticle[] = [];
          const dragDecay = Math.pow(0.985, dt * 60);
          for (const p of burstParticlesRef.current) {
            p.life += dt;
            if (p.life < p.maxLife) {
              p.ox += p.vx * dt;
              p.oy += p.vy * dt;
              p.vx *= dragDecay;
              p.vy *= dragDecay;
              const origin = screenMap.get(p.targetId) ?? centerScreen;
              const alpha = Math.max(0, 1 - p.life / p.maxLife);
              const px = origin.sx + p.ox;
              const py = origin.sy + p.oy;
              if (p.shape === 'star') {
                drawQuizStarShape(
                  ctx,
                  px,
                  py,
                  p.size,
                  p.life * p.spin,
                  p.color,
                  alpha
                );
              } else {
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(px, py, p.size * 0.72, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
              activeParticles.push(p);
            }
          }
          burstParticlesRef.current = activeParticles;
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

  const hitTestLandmark = useCallback(
    (clientX: number, clientY: number): string | null => {
      const canvas = canvasRef.current;
      if (!canvas) {
        return null;
      }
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
    },
    []
  );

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
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) {
      const hit = hitTestLandmark(e.clientX, e.clientY);
      if (hit !== hoveredId) {
        setHoveredId(hit);
      }
      return;
    }

    const totalDist = Math.hypot(
      e.clientX - drag.startX,
      e.clientY - drag.startY
    );
    if (totalDist > 6) {
      drag.moved = true;
    }

    if (drag.moved && containerRef.current) {
      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      const w = containerRef.current.clientWidth || 720;
      const h = containerRef.current.clientHeight || 500;
      const cam = cameraRef.current;
      const unitScale = Math.min(w, h) * 0.42 * cam.zoom;
      cam.followId = null;
      cam.x -= dx / unitScale;
      cam.y -= dy / unitScale;
      cam.targetX = cam.x;
      cam.targetY = cam.y;
    }
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId === e.pointerId) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      const wasMoved = drag.moved;
      drag.active = false;
      drag.pointerId = null;
      if (!wasMoved && e.type === 'pointerup') {
        const hitId = hitTestLandmark(e.clientX, e.clientY);
        if (hitId) {
          onSelectLandmark(hitId);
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
    cam.targetZoom = Math.min(
      MAX_ZOOM,
      Math.max(MIN_ZOOM, cam.targetZoom * multiplier)
    );
  };

  const handleResetView = () => {
    const cam = cameraRef.current;
    cam.followId = null;
    cam.targetX = 0;
    cam.targetY = 0;
    cam.targetZoom = 0.9;
  };

  return (
    <div className="galaxy-canvas-card">
      <div className="galaxy-canvas-toolbar" role="toolbar" aria-label="星空视角控制">
        <button
          type="button"
          className="galaxy-tool-btn"
          onClick={onTogglePause}
          aria-pressed={isPaused}
        >
          {isPaused ? '▶ 继续旋转' : '⏸ 暂停旋转'}
        </button>
        <button
          type="button"
          className="galaxy-tool-btn"
          onClick={() => handleZoomBy(1.25)}
          aria-label="放大银河系星图"
        >
          🔍 放大
        </button>
        <button
          type="button"
          className="galaxy-tool-btn"
          onClick={() => handleZoomBy(0.8)}
          aria-label="缩小银河系星图"
        >
          🔭 缩小
        </button>
        <button
          type="button"
          className="galaxy-tool-btn"
          onClick={handleResetView}
        >
          看银河全景
        </button>
      </div>

      <div
        ref={containerRef}
        className="galaxy-canvas-stage"
        data-testid="galaxy-canvas-stage"
      >
        <canvas
          ref={canvasRef}
          className={`galaxy-canvas ${hoveredId ? 'is-hover-landmark' : ''}`}
          aria-label="银河系互动星空图，可以点击奇观地标或拖动探索"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => setHoveredId(null)}
          onWheel={handleWheel}
        />
      </div>
    </div>
  );
}
