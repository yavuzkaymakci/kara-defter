// Ses altyapısı (GAME_DESIGN.md 7.3). MVP'de ses dosyası yok; arayüz şimdiden sabit ki
// ileride Web Audio / howler tabanlı bir uygulama kodun geri kalanına dokunmadan takılabilsin.

export type SoundId = 'rain' | 'radio_static' | 'heartbeat' | 'ui_tap' | 'minigame_success' | 'minigame_fail';

export interface SoundManager {
  /** iOS: ses ancak ilk kullanıcı dokunuşundan sonra açılabilir. */
  unlock(): void;
  play(id: SoundId): void;
  loop(id: SoundId): void;
  stop(id: SoundId): void;
  stopAll(): void;
  setMuted(muted: boolean): void;
}

class SilentSoundManager implements SoundManager {
  unlock(): void {}
  play(): void {}
  loop(): void {}
  stop(): void {}
  stopAll(): void {}
  setMuted(): void {}
}

export const sound: SoundManager = new SilentSoundManager();
