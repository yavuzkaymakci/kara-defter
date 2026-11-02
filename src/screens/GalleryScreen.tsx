import { useState } from 'react';
import { ChapterCover } from '../art/ChapterCover';
import { PORTRAIT_IDS, Portrait, type EgeOutfit, type PortraitId } from '../art/Portrait';
import { PresentationView } from '../art/Presentation';
import { StoryBackground } from '../components/StoryBackground';
import { ScreenHeader } from '../components/ScreenHeader';
import { speakerName, story } from '../content/story';
import { EXPRESSIONS, PRESENTATIONS, type Expression, type Presentation, type StoryNode } from '../engine/types';
import { BACKGROUND_KEYS, type BackgroundKey } from '../theme/backgrounds';
import './GalleryScreen.css';

// Geliştirici galerisi (13.7): her karakterin ifadeleri, her mekan, her sunum, her bölüm kapağı.

type Tab = 'people' | 'places' | 'shows' | 'covers';
const TABS: [Tab, string][] = [
  ['people', 'Karakterler'],
  ['places', 'Mekanlar'],
  ['shows', 'Sunumlar'],
  ['covers', 'Kapaklar'],
];
const EXPRESSION_TR: Record<Expression, string> = { neutral: 'Nötr', tense: 'Gergin', angry: 'Öfkeli', afraid: 'Korkmuş' };
const MOODS: NonNullable<StoryNode['mood']>[] = ['calm', 'tense', 'danger', 'mystery'];
const MOOD_TR: Record<string, string> = { calm: 'Sakin', tense: 'Gergin', danger: 'Tehlike', mystery: 'Gizem' };
const OUTFITS: [EgeOutfit, string][] = [
  ['hoodie', 'Bölüm 1–4'],
  ['jacket', 'Bölüm 5–8'],
  ['coat', 'Bölüm 9'],
];
const SAMPLE: Record<Presentation, Partial<StoryNode>> = {
  panel: { speaker: 'kenan', expression: 'angry', caption: 'Kapıda', mood: 'danger' },
  phone: { caption: 'Fotoğraf · 03:12' },
  radio: { caption: '...defteri onlara verme...' },
  notebook: { caption: 'Ege — otuz gün sonra' },
  headline: { caption: 'Yedi dakikalık kesinti: üç kişiden haber yok' },
};

function Chips<T extends string>({ items, value, onPick }: { items: [T, string][]; value: T; onPick: (v: T) => void }) {
  return (
    <div className="gallery__chips scroll-x">
      {items.map(([id, label]) => (
        <button key={id} type="button" className={id === value ? 'is-active' : ''} onClick={() => onPick(id)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function GalleryScreen() {
  const [tab, setTab] = useState<Tab>('people');
  const [who, setWho] = useState<PortraitId>('ege');
  const [expr, setExpr] = useState<Expression>('neutral');
  const [outfit, setOutfit] = useState<EgeOutfit>('hoodie');
  const [place, setPlace] = useState<BackgroundKey>('home_night');
  const [mood, setMood] = useState<NonNullable<StoryNode['mood']>>('calm');
  const [show, setShow] = useState<Presentation>('panel');
  const [cover, setCover] = useState(0);

  const placeIndex = BACKGROUND_KEYS.indexOf(place);
  const stepPlace = (d: number) => setPlace(BACKGROUND_KEYS[(placeIndex + d + BACKGROUND_KEYS.length) % BACKGROUND_KEYS.length]);
  const chapter = story.chapters[cover];

  return (
    <div className="screen gallery">
      {tab === 'places' && <StoryBackground node={{ id: `g-${place}-${mood}`, text: '', background: place, mood }} />}
      <div className="gallery__top">
        <ScreenHeader title="Galeri" />
        <Chips items={TABS} value={tab} onPick={setTab} />
      </div>

      {tab === 'people' && (
        <>
          <Chips items={PORTRAIT_IDS.map((id) => [id, speakerName(id) ?? id] as [PortraitId, string])} value={who} onPick={setWho} />
          <div className="gallery__portrait">
            <Portrait id={who} expression={expr} outfit={outfit} />
          </div>
          <Chips items={EXPRESSIONS.map((e) => [e, EXPRESSION_TR[e]] as [Expression, string])} value={expr} onPick={setExpr} />
          {who === 'ege' && <Chips items={OUTFITS} value={outfit} onPick={setOutfit} />}
        </>
      )}

      {tab === 'places' && (
        <div className="gallery__places">
          <div className="gallery__label">
            {placeIndex + 1}/{BACKGROUND_KEYS.length} · {place}
          </div>
          <Chips items={MOODS.map((m) => [m, MOOD_TR[m]] as [typeof m, string])} value={mood} onPick={setMood} />
          <div className="gallery__nav">
            <button type="button" onClick={() => stepPlace(-1)} aria-label="Önceki mekan">
              ‹
            </button>
            <button type="button" onClick={() => stepPlace(1)} aria-label="Sonraki mekan">
              ›
            </button>
          </div>
        </div>
      )}

      {tab === 'shows' && (
        <>
          <Chips items={PRESENTATIONS.map((p) => [p, p] as [Presentation, string])} value={show} onPick={setShow} />
          <div className="gallery__show">
            <PresentationView node={{ id: `show-${show}`, text: '', presentation: show, ...SAMPLE[show] }} />
          </div>
        </>
      )}

      {tab === 'covers' && (
        <>
          <div className="gallery__cover">
            <ChapterCover key={chapter.id} number={cover + 1} title={chapter.title} day={chapter.startDay} cover={chapter.cover} onDone={() => {}} />
          </div>
          <Chips items={story.chapters.map((_, i) => [String(i), `${i + 1}`] as [string, string])} value={String(cover)} onPick={(v) => setCover(Number(v))} />
        </>
      )}
    </div>
  );
}
