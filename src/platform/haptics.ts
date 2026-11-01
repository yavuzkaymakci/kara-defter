import type { HapticStyle } from '../engine/types';

// navigator.vibrate yalnızca Android'de çalışır; iOS Safari'de yoktur ve sessizce atlanır.
const patterns: Record<HapticStyle | 'tick' | 'heartbeat', number | number[]> = {
  tick: 8,
  light: 15,
  heavy: 45,
  warning: [30, 60, 30],
  heartbeat: [18, 110, 28],
};

let enabled = true;

export function setHapticsEnabled(value: boolean): void {
  enabled = value;
}

export function haptic(style: keyof typeof patterns): void {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(patterns[style]);
  } catch {
    // Bazı tarayıcılar kullanıcı etkileşimi olmadan titreşimi reddeder.
  }
}
