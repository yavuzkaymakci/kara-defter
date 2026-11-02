// Hikaye veri şeması. Bu bölüm GAME_DESIGN.md 8.3 ile birebir aynıdır; değiştirmeden önce tasarım dokümanını güncelle.

export type StatKey = 'money' | 'debt' | 'day' | 'rep_street' | 'heat' | 'energy';
export type RelationKey = 'kenan_trust' | 'leyla_trust' | 'rizza_trust' | 'nil_trust';

export type Condition =
  | { type: 'stat'; key: StatKey; op: '>=' | '<=' | '==' | '>' | '<'; value: number }
  | { type: 'relation'; key: RelationKey; op: '>=' | '<=' | '==' | '>' | '<'; value: number }
  | { type: 'flag'; key: string; equals?: string | number | boolean; exists?: boolean }
  | { type: 'all'; conditions: Condition[] }
  | { type: 'any'; conditions: Condition[] }
  | { type: 'not'; condition: Condition };

export type Effect =
  | { type: 'stat'; key: StatKey; add?: number; set?: number }
  | { type: 'relation'; key: RelationKey; add: number }
  | { type: 'flag'; key: string; value: string | number | boolean }
  | { type: 'notebook'; entryId: string } // defterde giriş aç
  | { type: 'remember'; text: string } // "Bu seçim hatırlanacak" bildirimi
  | { type: 'advanceDay'; days: number }
  | { type: 'haptic'; style: 'light' | 'heavy' | 'warning' };

export interface Choice {
  id: string;
  text: string;
  conditions?: Condition[]; // sağlanmazsa seçenek gizlenir
  lockedHint?: string; // koşul sağlanmazsa gizlemek yerine kilitli göster
  effects?: Effect[];
  next: string; // hedef düğüm id
}

export interface MiniGameStep {
  type: 'lockpick' | 'cargo' | 'escape' | 'stealth' | 'negotiation' | 'frequency';
  difficulty: 1 | 2 | 3 | 4 | 5;
  params?: Record<string, unknown>;
  outcomes: { success: string; partial: string; fail: string }; // düğüm id'leri
  skipIf?: Condition[]; // örn. rizza_trust yüksekse atla
  skipTo?: string;
}

export interface TextVariant {
  conditions: Condition[];
  text: string;
}

export interface StoryNode {
  id: string; // "c01_door_arrival"
  speaker?: string; // karakter id'si veya null (anlatıcı)
  text: string;
  textVariants?: TextVariant[]; // koşula göre değişen metin (ilk eşleşen kullanılır)
  background?: string; // arka plan anahtarı
  mood?: 'calm' | 'tense' | 'danger' | 'mystery';
  onEnter?: Effect[];
  choices?: Choice[];
  timer?: { seconds: number; timeoutChoiceId: string };
  minigame?: MiniGameStep;
  next?: string; // seçim yoksa otomatik geçiş
  branches?: { conditions: Condition[]; next: string }[]; // görünmez dallanma (ilk eşleşen)
  goto?: 'hub' | 'chapterEnd';
  cliffhanger?: boolean;
  // --- 13. Görsel Kimlik (isteğe bağlı; 8.3'teki alanları değiştirmez) ---
  /** Konuşan karakterin ifadesi (yoksa neutral). */
  expression?: Expression;
  /** Sinematik sunum: panel, telefon, radyo, defter sayfası, manşet. */
  presentation?: Presentation;
  /** Sunumda görünen metin (telefon mesajı, manşet, el yazısı, panel ses efekti). */
  caption?: string;
}

export type Expression = 'neutral' | 'tense' | 'angry' | 'afraid';
export type Presentation = 'panel' | 'phone' | 'radio' | 'notebook' | 'headline';
export type CoverKey = 'door' | 'notebook' | 'crane' | 'shadow' | 'cards' | 'bulb' | 'elevator' | 'radio' | 'photo';
export const EXPRESSIONS: readonly Expression[] = ['neutral', 'tense', 'angry', 'afraid'];
export const PRESENTATIONS: readonly Presentation[] = ['panel', 'phone', 'radio', 'notebook', 'headline'];
export const COVER_KEYS: readonly CoverKey[] = ['door', 'notebook', 'crane', 'shadow', 'cards', 'bulb', 'elevator', 'radio', 'photo'];
/** Bu sunumlar caption olmadan anlamsızdır. */
export const CAPTION_REQUIRED: readonly Presentation[] = ['phone', 'notebook', 'headline'];

export interface Chapter {
  id: string; // "s1c01"
  title: string;
  startDay: number;
  startNode: string;
  nodes: Record<string, StoryNode>;
  /** Bölüm kapak kartındaki sembol (13.6). */
  cover?: CoverKey;
}

// ---------------------------------------------------------------------------
// Motorun çalışma zamanı tipleri (8.3'te yok; GAME_DESIGN.md 12. bölümde belgelendi)
// ---------------------------------------------------------------------------

export type MiniGameType = MiniGameStep['type'];
export type MiniGameResult = 'fail' | 'partial' | 'success';
export type FlagValue = string | number | boolean;
export type CompareOp = '>=' | '<=' | '==' | '>' | '<';
export type HapticStyle = 'light' | 'heavy' | 'warning';

export type Stats = Record<StatKey, number>;
export type Relations = Record<RelationKey, number>;

export interface Character {
  id: string;
  name: string;
  /** İlişkiler ekranı için (yalnızca ilişki puanı olan karakterlerde). */
  role?: string;
  bio?: string;
  relation?: RelationKey;
  /** Karakterin tanışıldığı bölüm; o bölüme gelinmeden İlişkiler ekranında görünmez. */
  metIn?: string;
}

export interface NotebookEntry {
  id: string;
  title: string;
  date?: string;
  text: string;
  /** Verilirse Hub'daki "Defteri incele" aksiyonu, koşullar sağlandığında bu girişi açabilir. */
  hubUnlock?: { conditions?: Condition[] };
}

export type HubEventAction = 'info' | 'radio';

/** Hub'da "Bilgi topla" ya da "Radyoyu dinle" ile tetiklenen kısa olay (hub_events.json). */
export interface HubEvent {
  id: string;
  action: HubEventAction;
  title: string;
  text: string;
  speaker?: string;
  conditions?: Condition[];
  effects?: Effect[];
  /** true ise oyun boyunca bir kez görülür. */
  once?: boolean;
  /** Rastgele seçimde ağırlık (varsayılan 1). */
  weight?: number;
  /** Verilirse kart yerine bu yan sahne oynanır (side_scenes.json'daki sahnenin id'si). */
  scene?: string;
}

/** Tüm içerik dosyalarından derlenmiş hikaye. */
export interface Story {
  /** startDay'e göre sıralı. */
  chapters: Chapter[];
  notebook: NotebookEntry[];
  characters: Character[];
  hubEvents: HubEvent[];
  /** Hub'dan tetiklenen kısa yan sahneler (tuhaf olaylar). Bölüm sırasına girmez; `goto: "hub"` ile biter. */
  scenes: Chapter[];
}

/** `next` alanında kullanılabilen özel hedef: heat_overflow sahnesinden kesilen yere dönüş. */
export const RESUME = '@resume';

/** Oyuncunun şu an nerede olduğu. */
export type Location =
  | { kind: 'node'; nodeId: string }
  | { kind: 'hub' }
  | { kind: 'chapterEnd'; chapterId: string };

/** "Bu seçim hatırlanacak" ile işaretlenen bir seçimin kaydı; ileride "Hatırlıyor musun?" için kullanılır. */
export interface Memory {
  day: number;
  text: string;
  /** Kaydedildiği andaki seçim sayısı; hatırlatma ancak sonraki bir seçimden sonra gösterilir. */
  choicesAt: number;
}

export interface ChoiceRecord {
  chapterId: string;
  nodeId: string;
  choiceId: string;
  day: number;
  timedOut: boolean;
}

/** Motorun UI'ya ilettiği tek seferlik olaylar. UI gösterdikten sonra temizler. */
export type EngineEvent =
  | { type: 'remember'; text: string }
  | { type: 'recall'; text: string }
  | { type: 'haptic'; style: HapticStyle }
  | { type: 'notebook'; entryId: string }
  | { type: 'dayAdvanced'; day: number }
  | { type: 'heatOverflow' }
  /** Hub'da gösterilecek kısa sahne kartı (bilgi, radyo, defter, baskın, maaş). */
  | { type: 'message'; title: string; text: string; speaker?: string };

/** Hub'ın kendi takip ettiği, içerikten bağımsız durum. */
export interface HubState {
  /** Bir kez görülen Hub olaylarının id'leri. */
  seen: string[];
  /** Radyonun en son dinlendiği gün. */
  radioDay: number;
  /** Gece vardiyasının en son yapıldığı gün. */
  nightShiftDay: number;
}

export interface GameState {
  stats: Stats;
  relations: Relations;
  flags: Record<string, FlagValue>;
  /** Açılmış defter girişleri (sıralı, tekrarsız). */
  notebook: string[];
  /** Hatırlanacak seçimlerin flag anahtarına göre kaydı. */
  memories: Record<string, Memory>;
  chapterId: string;
  location: Location;
  /** heat_overflow sahnesi bitince dönülecek düğüm. */
  resumeNodeId: string | null;
  completedChapters: string[];
  choiceLog: ChoiceRecord[];
  lastMiniGame: { type: MiniGameType; result: MiniGameResult; score: number } | null;
  hub: HubState;
  events: EngineEvent[];
}

export const STAT_KEYS: readonly StatKey[] = ['money', 'debt', 'day', 'rep_street', 'heat', 'energy'];
export const RELATION_KEYS: readonly RelationKey[] = ['kenan_trust', 'leyla_trust', 'rizza_trust', 'nil_trust'];
export const MINIGAME_TYPES: readonly MiniGameType[] = ['lockpick', 'cargo', 'escape', 'stealth', 'negotiation', 'frequency'];
export const COMPARE_OPS: readonly CompareOp[] = ['>=', '<=', '==', '>', '<'];
