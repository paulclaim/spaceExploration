import { useSyncExternalStore } from 'react';

export type SoundEffectType =
  | 'tap'
  | 'select'
  | 'sparkle'
  | 'rocket'
  | 'celebrate'
  | 'blackhole'
  | 'pulsar'
  | 'nebula'
  | 'quizRight'
  | 'quizTryAgain'
  | 'countdown'
  | 'docking'
  | 'parachute';

export interface SpeechState {
  muted: boolean;
  speaking: boolean;
  currentText: string;
  currentLang: 'zh' | 'en' | null;
  source: string | null;
  speechSupported: boolean;
  audioSupported: boolean;
}

type Listener = () => void;

interface ToneSpec {
  freq: number;
  endFreq?: number;
  startOffset?: number;
  duration: number;
  type?: OscillatorType;
  peakGain?: number;
}

const isSpeechSupported = (): boolean =>
  typeof window !== 'undefined' &&
  'speechSynthesis' in window &&
  typeof SpeechSynthesisUtterance !== 'undefined';

const getAudioContextCtor = (): typeof AudioContext | null => {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
};

let state: SpeechState = {
  muted: false,
  speaking: false,
  currentText: '',
  currentLang: null,
  source: null,
  speechSupported: isSpeechSupported(),
  audioSupported: getAudioContextCtor() !== null,
};

const listeners = new Set<Listener>();
let audioCtx: AudioContext | null = null;
let speechSessionId = 0;
let fallbackTimerId: ReturnType<typeof setTimeout> | null = null;
const idleSpeech = { speaking: false, currentText: '', currentLang: null, source: null };
const SPEECH_START_TIMEOUT_MS = 5000;
const SPEECH_STALL_TIMEOUT_MS = 60000;

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

function updateState(partial: Partial<SpeechState>): void {
  state = { ...state, ...partial };
  notify();
}

function clearFallbackTimer(): void {
  if (fallbackTimerId !== null) {
    clearTimeout(fallbackTimerId);
    fallbackTimerId = null;
  }
}

function getSynth(): SpeechSynthesis | null {
  if (!isSpeechSupported()) return null;
  return window.speechSynthesis;
}

function getAudioContext(): AudioContext | null {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;

  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function pickVoice(voices: SpeechSynthesisVoice[], lang: 'zh' | 'en'): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  const preferredPatterns =
    lang === 'zh'
      ? [/tingting/i, /xiaoxiao/i, /meijia/i, /yunxi/i, /google.*普通话/i, /^zh[-_]?cn$/i]
      : [/samantha/i, /ava/i, /allison/i, /aria/i, /jenny/i, /google us english/i, /^en[-_]?us$/i];

  const langRegex = lang === 'zh' ? /^zh/i : /^en/i;
  const regionRegex = lang === 'zh' ? /^zh[-_]?cn/i : /^en[-_]?us/i;

  const matching = voices.filter((v) => langRegex.test(v.lang));
  if (matching.length === 0) return null;

  const localRegionVoices = matching.filter((v) => v.localService && regionRegex.test(v.lang));
  for (const quality of [/\bpremium\b|优质|優質/i, /\benhanced\b|增强|增強/i]) {
    const found = localRegionVoices.find((v) => quality.test(v.name) || quality.test(v.voiceURI));
    if (found) return found;
  }

  for (const pattern of preferredPatterns) {
    const found = matching.find((v) => pattern.test(v.name) || pattern.test(v.lang));
    if (found) return found;
  }

  return matching.find((v) => regionRegex.test(v.lang)) ?? matching[0];
}

function scheduleTone(ctx: AudioContext, spec: ToneSpec): void {
  const now = ctx.currentTime + (spec.startOffset ?? 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const peak = spec.peakGain ?? 0.14;

  osc.type = spec.type ?? 'sine';
  osc.frequency.setValueAtTime(spec.freq, now);
  if (spec.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, spec.endFreq), now + spec.duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.015, spec.duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + spec.duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + spec.duration + 0.02);
}

function scheduleNoiseSweep(
  ctx: AudioContext,
  startFreq: number,
  endFreq: number,
  duration: number,
  peakGain: number,
): void {
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  const now = ctx.currentTime;
  filter.frequency.setValueAtTime(startFreq, now);
  filter.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  source.start(now);
  source.stop(now + duration + 0.02);
}

const SFX_SEQUENCES: Record<Exclude<SoundEffectType, 'rocket'>, ToneSpec[]> = {
  tap: [{ freq: 520, endFreq: 780, duration: 0.07, type: 'sine', peakGain: 0.12 }],
  select: [
    { freq: 523.25, duration: 0.09, type: 'triangle', peakGain: 0.13 },
    { freq: 783.99, startOffset: 0.07, duration: 0.12, type: 'triangle', peakGain: 0.14 },
  ],
  sparkle: [
    { freq: 1046.5, startOffset: 0, duration: 0.09, type: 'sine', peakGain: 0.1 },
    { freq: 1318.51, startOffset: 0.06, duration: 0.09, type: 'sine', peakGain: 0.1 },
    { freq: 1567.98, startOffset: 0.12, duration: 0.11, type: 'sine', peakGain: 0.11 },
    { freq: 2093.0, startOffset: 0.18, duration: 0.16, type: 'sine', peakGain: 0.1 },
  ],
  celebrate: [
    { freq: 523.25, startOffset: 0, duration: 0.11, type: 'triangle', peakGain: 0.14 },
    { freq: 659.25, startOffset: 0.09, duration: 0.11, type: 'triangle', peakGain: 0.14 },
    { freq: 783.99, startOffset: 0.18, duration: 0.13, type: 'triangle', peakGain: 0.15 },
    { freq: 1046.5, startOffset: 0.28, duration: 0.28, type: 'sine', peakGain: 0.16 },
    { freq: 1567.98, startOffset: 0.36, duration: 0.24, type: 'sine', peakGain: 0.09 },
  ],
  blackhole: [
    { freq: 190, endFreq: 52, startOffset: 0, duration: 0.6, type: 'sine', peakGain: 0.18 },
    { freq: 142, endFreq: 48, startOffset: 0.05, duration: 0.55, type: 'triangle', peakGain: 0.11 },
  ],
  pulsar: [
    { freq: 987.77, startOffset: 0, duration: 0.07, type: 'sine', peakGain: 0.13 },
    { freq: 1318.51, startOffset: 0.14, duration: 0.08, type: 'sine', peakGain: 0.13 },
    { freq: 987.77, startOffset: 0.28, duration: 0.07, type: 'sine', peakGain: 0.1 },
  ],
  nebula: [
    { freq: 261.63, startOffset: 0, duration: 0.52, type: 'sine', peakGain: 0.1 },
    { freq: 392.0, startOffset: 0.08, duration: 0.48, type: 'triangle', peakGain: 0.09 },
    { freq: 659.25, startOffset: 0.16, duration: 0.44, type: 'sine', peakGain: 0.08 },
  ],
  quizRight: [
    { freq: 659.25, startOffset: 0, duration: 0.09, type: 'triangle', peakGain: 0.14 },
    { freq: 880.0, startOffset: 0.08, duration: 0.1, type: 'triangle', peakGain: 0.15 },
    { freq: 1046.5, startOffset: 0.16, duration: 0.2, type: 'sine', peakGain: 0.15 },
  ],
  quizTryAgain: [
    { freq: 392.0, startOffset: 0, duration: 0.12, type: 'sine', peakGain: 0.12 },
    { freq: 329.63, startOffset: 0.11, duration: 0.16, type: 'sine', peakGain: 0.11 },
  ],
  countdown: [
    { freq: 587.33, startOffset: 0, duration: 0.08, type: 'triangle', peakGain: 0.14 },
    { freq: 587.33, startOffset: 0.22, duration: 0.08, type: 'triangle', peakGain: 0.14 },
    { freq: 587.33, startOffset: 0.44, duration: 0.08, type: 'triangle', peakGain: 0.14 },
    { freq: 880.0, startOffset: 0.66, duration: 0.16, type: 'sine', peakGain: 0.17 },
    { freq: 110.0, endFreq: 75.0, startOffset: 0.68, duration: 0.45, type: 'sawtooth', peakGain: 0.1 },
  ],
  docking: [
    { freq: 440.0, startOffset: 0, duration: 0.09, type: 'triangle', peakGain: 0.13 },
    { freq: 659.25, startOffset: 0.09, duration: 0.12, type: 'sine', peakGain: 0.15 },
    { freq: 880.0, startOffset: 0.18, duration: 0.16, type: 'sine', peakGain: 0.12 },
  ],
  parachute: [
    { freq: 523.25, endFreq: 783.99, startOffset: 0, duration: 0.16, type: 'sine', peakGain: 0.12 },
    { freq: 783.99, endFreq: 523.25, startOffset: 0.18, duration: 0.28, type: 'sine', peakGain: 0.11 },
    { freq: 659.25, endFreq: 440.0, startOffset: 0.34, duration: 0.3, type: 'triangle', peakGain: 0.09 },
  ],
};

function speakUtterance(
  text: string,
  lang: 'zh' | 'en',
  rate: number,
  pitch: number,
  sessionId: number,
  source?: string,
  onComplete?: () => void,
): void {
  const trimmed = text.trim();
  if (state.muted || !trimmed) return;

  const synth = getSynth();
  if (!synth) {
    // 非语音环境下不抛错也不让状态卡在 speaking: true
    updateState(idleSpeech);
    return;
  }

  try {
    synth.cancel();
  } catch {
    // 忽略部分宿主浏览器的取消异常
  }

  updateState({
    speaking: true,
    currentText: trimmed,
    currentLang: lang,
    source: source ?? null,
  });

  try {
    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = lang === 'zh' ? 'zh-CN' : 'en-US';
    utterance.rate = rate;
    utterance.pitch = pitch;

    const voice = pickVoice(synth.getVoices(), lang);
    if (voice) {
      utterance.voice = voice;
    }

    let settled = false;
    const finishIfCurrent = (runCallback: boolean, cancel = false): void => {
      if (settled || sessionId !== speechSessionId) return;
      settled = true;
      clearFallbackTimer();
      if (cancel) {
        try {
          synth.cancel();
        } catch {
          // 仍然释放语音状态，让领航可以继续。
        }
      }
      if (runCallback && onComplete && !state.muted) {
        onComplete();
      } else {
        updateState(idleSpeech);
      }
    };

    const watchForStall = (): void => {
      if (settled || sessionId !== speechSessionId) return;
      clearFallbackTimer();
      // 有些语音不报告分词事件，长段落按字数和语速留出时间。
      const stallTimeout = Math.max(SPEECH_STALL_TIMEOUT_MS, trimmed.length * 700 / rate);
      fallbackTimerId = setTimeout(() => finishIfCurrent(false, true), stallTimeout);
    };
    utterance.onstart = watchForStall;
    utterance.onboundary = watchForStall;
    utterance.onend = () => finishIfCurrent(true);
    utterance.onerror = () => finishIfCurrent(false);

    clearFallbackTimer();
    fallbackTimerId = setTimeout(() => {
      if (synth.speaking) {
        watchForStall();
      } else {
        finishIfCurrent(false, true);
      }
    }, SPEECH_START_TIMEOUT_MS);

    synth.speak(utterance);
  } catch {
    clearFallbackTimer();
    if (sessionId === speechSessionId) {
      updateState(idleSpeech);
    }
  }
}

export const audioService = {
  getState(): SpeechState {
    return state;
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  setMuted(muted: boolean): void {
    if (state.muted === muted) return;
    if (muted) {
      speechSessionId += 1;
      clearFallbackTimer();
      const synth = getSynth();
      if (synth) {
        try {
          synth.cancel();
        } catch {
          // ignore
        }
      }
      updateState({
        ...idleSpeech,
        muted: true,
      });
    } else {
      updateState({ muted: false });
    }
  },

  toggleMuted(): void {
    this.setMuted(!state.muted);
  },

  stopSpeech(): void {
    speechSessionId += 1;
    clearFallbackTimer();
    const synth = getSynth();
    if (synth) {
      try {
        synth.cancel();
      } catch {
        // ignore
      }
    }
    if (state.speaking || state.currentText !== '' || state.currentLang !== null) {
      updateState(idleSpeech);
    }
  },

  speakZh(text: string, source?: string): void {
    if (state.muted || !text.trim()) return;
    speechSessionId += 1;
    speakUtterance(text, 'zh', 0.96, 1.08, speechSessionId, source);
  },

  speakEnWord(word: string, slow = true, source?: string): void {
    if (state.muted || !word.trim()) return;
    speechSessionId += 1;
    const rate = slow ? 0.78 : 0.88;
    speakUtterance(word, 'en', rate, 1.04, speechSessionId, source);
  },

  speakFollowAlong(zh: string, en: string, source?: string): void {
    if (state.muted) return;
    const cleanZh = zh.trim();
    const cleanEn = en.trim();
    if (!cleanZh && !cleanEn) return;

    if (!cleanZh) {
      this.speakEnWord(cleanEn, true, source);
      return;
    }

    speechSessionId += 1;
    const currentSession = speechSessionId;
    const prompt = cleanZh.startsWith('跟我一起念') ? cleanZh : `跟我一起念：${cleanZh}`;

    speakUtterance(prompt, 'zh', 0.96, 1.08, currentSession, source, () => {
      if (currentSession !== speechSessionId || state.muted || !cleanEn) {
        updateState(idleSpeech);
        return;
      }
      speakUtterance(cleanEn, 'en', 0.78, 1.04, currentSession, source);
    });
  },

  playSfx(type: SoundEffectType): void {
    if (state.muted) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      if (type === 'rocket') {
        scheduleNoiseSweep(ctx, 320, 1900, 0.52, 0.14);
        scheduleTone(ctx, { freq: 65, endFreq: 220, duration: 0.5, type: 'triangle', peakGain: 0.13 });
        return;
      }

      const tones = SFX_SEQUENCES[type];
      for (const spec of tones) {
        scheduleTone(ctx, spec);
      }
    } catch {
      // 安全降级，避免音频节点异常影响交互
    }
  },
};

export function useAudioState(): SpeechState {
  return useSyncExternalStore(audioService.subscribe, audioService.getState, audioService.getState);
}
