/**
 * QuestOS v2 — Subtle Optional Web Audio Synthesized Chimes
 * Lazily creates AudioContext on first user gesture. Respects soundMuted flag.
 */

let audioCtx = null;

function getCtx(muted) {
  if (muted) return null;
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(ctx, freq, startOffset, duration, gainPeak = 0.05, type = 'sine') {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSoftTap(muted = false) {
  const ctx = getCtx(muted);
  if (!ctx) return;
  playTone(ctx, 420, 0, 0.065, 0.022, 'triangle');
}

export function playQuestComplete(muted = false) {
  const ctx = getCtx(muted);
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.18, 0.045, 'sine');     // C5
  playTone(ctx, 659.25, 0.065, 0.24, 0.05, 'sine');  // E5
}

export function playShieldActivate(muted = false) {
  const ctx = getCtx(muted);
  if (!ctx) return;
  playTone(ctx, 392.0, 0, 0.28, 0.045, 'triangle');  // G4
  playTone(ctx, 587.33, 0.07, 0.34, 0.04, 'sine');   // D5
  playTone(ctx, 783.99, 0.14, 0.42, 0.032, 'sine');  // G5
}

export function playDayCleared(muted = false) {
  const ctx = getCtx(muted);
  if (!ctx) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
    playTone(ctx, f, idx * 0.08, 0.38, 0.045, 'sine');
  });
}

export function playRankUp(muted = false) {
  const ctx = getCtx(muted);
  if (!ctx) return;
  [440, 554.37, 659.25, 880].forEach((f, idx) => {
    playTone(ctx, f, idx * 0.09, 0.45, 0.05, 'triangle');
  });
}

export function playFocusBell(muted = false) {
  const ctx = getCtx(muted);
  if (!ctx) return;
  playTone(ctx, 432.0, 0, 0.65, 0.045, 'sine');
  playTone(ctx, 648.0, 0.04, 0.55, 0.022, 'sine');
}

export function playBreathCue(muted = false) {
  const ctx = getCtx(muted);
  if (!ctx) return;
  playTone(ctx, 293.66, 0, 0.4, 0.03, 'sine');       // D4
}
