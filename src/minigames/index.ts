import type { MiniGameType } from '../engine/types';
import { CargoGame } from './cargo/CargoGame';
import type { MiniGameDefinition } from './core/types';
import { EscapeGame } from './escape/EscapeGame';
import { FrequencyGame } from './frequency/FrequencyGame';
import { LockpickGame } from './lockpick/LockpickGame';
import { NegotiationGame } from './negotiation/NegotiationGame';
import { StealthGame } from './stealth/StealthGame';

export const MINIGAMES: Record<MiniGameType, MiniGameDefinition> = {
  lockpick: {
    type: 'lockpick',
    title: 'Kilit Açma',
    rule: (p) =>
      p?.dark
        ? 'Karanlıkta fenerin göstergeyle döner; turuncu bölgeyi görünce dokun.'
        : 'Gösterge turuncu bölgedeyken dokun, pimleri tek tek oturt.',
    create: (c) => new LockpickGame(c),
  },
  cargo: {
    type: 'cargo',
    title: 'Yük Yerleştirme',
    rule: () => "Konteynerleri sürükleyip ambara yerleştir; süre bitmeden %85'ini doldur.",
    create: (c) => new CargoGame(c),
  },
  escape: {
    type: 'escape',
    title: 'Kaçış',
    rule: () => 'Sağa sola kaydırıp engellerden kaç; üç kez çarparsan yakalanırsın.',
    create: (c) => new EscapeGame(c),
  },
  stealth: {
    type: 'stealth',
    title: 'Gizlenme',
    rule: (p) =>
      p?.mode === 'follow'
        ? 'Turuncu hedefi izle: fazla uzaklaşma, ünlem görünce görüş alanından çık.'
        : 'Yan kareye dokunup ilerle; kırmızı alanlara girmeden turuncu kareye ulaş.',
    create: (c) => new StealthGame(c),
  },
  negotiation: {
    type: 'negotiation',
    title: 'Pazarlık',
    rule: () => "İlgi yeşil bölgedeyken TEKLİF ET'e bas; sabrı tükenirse turu kaybedersin.",
    create: (c) => new NegotiationGame(c),
  },
  frequency: {
    type: 'frequency',
    title: 'Frekans Yakalama',
    rule: () => 'Kadranı çevir, parazitin içinden sinyali bul ve tut.',
    create: (c) => new FrequencyGame(c),
  },
};
