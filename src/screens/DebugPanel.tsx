import { useMemo, useState } from 'react';
import { story } from '../content/story';
import { applyEffects } from '../engine/effects';
import { enterNode, startChapter } from '../engine/storyEngine';
import { MINIGAME_TYPES, RELATION_KEYS, STAT_KEYS, type FlagValue, type GameState } from '../engine/types';
import { MINIGAMES } from '../minigames';
import { useGameStore } from '../state/gameStore';
import './DebugPanel.css';

// Geliştirici menüsü (8.6). Yalnızca platform/debug.ts izin verirse App tarafından takılır.

type Tab = 'nodes' | 'stats' | 'flags' | 'mini' | 'save';

const TABS: [Tab, string][] = [
  ['nodes', 'Düğüm'],
  ['stats', 'Durum'],
  ['flags', 'Flag'],
  ['mini', 'Mini'],
  ['save', 'Kayıt'],
];

export function DebugPanel() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('nodes');
  const game = useGameStore((s) => s.game);
  const newGame = useGameStore((s) => s.newGame);

  return (
    <>
      <button type="button" className="dbg-toggle" onClick={() => setOpen((o) => !o)} aria-label="Geliştirici menüsü">
        DEV
      </button>
      {open && (
        <div className="dbg" onClick={(e) => e.stopPropagation()}>
          <div className="dbg__head">
            <nav className="dbg__tabs">
              {TABS.map(([id, label]) => (
                <button key={id} type="button" className={tab === id ? 'is-active' : ''} onClick={() => setTab(id)}>
                  {label}
                </button>
              ))}
            </nav>
            <button type="button" className="dbg__close" onClick={() => setOpen(false)} aria-label="Kapat">
              ✕
            </button>
          </div>
          <div className="dbg__where">
            {game ? `${game.chapterId} › ${game.location.kind === 'node' ? game.location.nodeId : game.location.kind}` : 'Oyun yok'}
          </div>
          <div className="dbg__body scroll">
            {!game && tab !== 'save' && tab !== 'mini' ? (
              <button type="button" className="dbg__btn" onClick={newGame}>
                Yeni oyun başlat
              </button>
            ) : (
              <>
                {tab === 'nodes' && game && <NodesTab onJump={() => setOpen(false)} />}
                {tab === 'stats' && game && <StatsTab game={game} />}
                {tab === 'flags' && game && <FlagsTab game={game} />}
                {tab === 'mini' && <MiniTab onOpen={() => setOpen(false)} />}
                {tab === 'save' && <SaveTab />}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function NodesTab({ onJump }: { onJump: () => void }) {
  const debugSetGame = useGameStore((s) => s.debugSetGame);
  const navigate = useGameStore((s) => s.navigate);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const go = (fn: (g: GameState) => GameState) => {
    debugSetGame(fn);
    navigate('story');
    onJump();
  };

  return (
    <>
      <input className="dbg__input" placeholder="Düğüm ara…" value={query} onChange={(e) => setQuery(e.target.value)} />
      {story.chapters.map((ch) => {
        const ids = Object.keys(ch.nodes).filter((id) => !q || id.toLowerCase().includes(q));
        if (!ids.length) return null;
        return (
          <section key={ch.id} className="dbg__group">
            <div className="dbg__group-head">
              <strong>
                {ch.id} · {ch.title}
              </strong>
              <button type="button" className="dbg__btn dbg__btn--small" onClick={() => go((g) => startChapter(story, g, ch.id))}>
                Bölümü başlat
              </button>
            </div>
            {ids.map((id) => (
              <button
                key={id}
                type="button"
                className="dbg__node"
                onClick={() =>
                  go((g) => {
                    // Bölümün başlangıç gününden önceye atlanmasın (Hub ve gün sayacı tutarlı kalsın).
                    const day = Math.max(g.stats.day, ch.startDay);
                    return enterNode(story, { ...g, resumeNodeId: null, stats: { ...g.stats, day } }, id);
                  })
                }
              >
                {id}
              </button>
            ))}
          </section>
        );
      })}
    </>
  );
}

function NumberRow({ label, value, onSet, steps }: { label: string; value: number; onSet: (v: number) => void; steps: number[] }) {
  return (
    <div className="dbg__row">
      <span className="dbg__key">{label}</span>
      <div className="dbg__row-ctrl">
        {steps.map((s) => (
          <button key={s} type="button" className="dbg__btn dbg__btn--small" onClick={() => onSet(value + s)}>
            {s > 0 ? `+${s}` : s}
          </button>
        ))}
        <input
          className="dbg__input dbg__input--num"
          type="number"
          inputMode="numeric"
          value={value}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) onSet(v);
          }}
        />
      </div>
    </div>
  );
}

const STAT_STEPS: Record<string, number[]> = {
  money: [-10000, 10000],
  debt: [-50000, 50000],
  day: [-1, 1],
  rep_street: [-10, 10],
  heat: [-10, 10],
  energy: [-1, 1],
};

function StatsTab({ game }: { game: GameState }) {
  const debugSetGame = useGameStore((s) => s.debugSetGame);
  return (
    <>
      <h3 className="dbg__title">Stat</h3>
      {STAT_KEYS.map((key) => (
        <NumberRow
          key={key}
          label={key}
          value={game.stats[key]}
          steps={STAT_STEPS[key]}
          onSet={(v) =>
            debugSetGame((g) =>
              key === 'day' && v > g.stats.day
                ? applyEffects([{ type: 'advanceDay', days: v - g.stats.day }], g)
                : applyEffects([{ type: 'stat', key, set: v }], g),
            )
          }
        />
      ))}
      <h3 className="dbg__title">İlişki</h3>
      {RELATION_KEYS.map((key) => (
        <NumberRow
          key={key}
          label={key}
          value={game.relations[key]}
          steps={[-10, 10]}
          onSet={(v) => debugSetGame((g) => applyEffects([{ type: 'relation', key, add: v - g.relations[key] }], g))}
        />
      ))}
    </>
  );
}

function parseFlag(raw: string): FlagValue {
  const t = raw.trim();
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (t !== '' && Number.isFinite(Number(t))) return Number(t);
  return t;
}

function FlagsTab({ game }: { game: GameState }) {
  const debugSetGame = useGameStore((s) => s.debugSetGame);
  const [key, setKey] = useState('');
  const [value, setValue] = useState('true');
  const entries = useMemo(() => Object.entries(game.flags).sort(([a], [b]) => a.localeCompare(b)), [game.flags]);

  const setFlag = (k: string, v: FlagValue) => debugSetGame((g) => ({ ...g, flags: { ...g.flags, [k]: v } }));
  const removeFlag = (k: string) =>
    debugSetGame((g) => {
      const flags = { ...g.flags };
      delete flags[k];
      return { ...g, flags };
    });

  return (
    <>
      <div className="dbg__row">
        <input className="dbg__input" placeholder="flag_adi" value={key} onChange={(e) => setKey(e.target.value)} />
        <input className="dbg__input dbg__input--val" placeholder="değer" value={value} onChange={(e) => setValue(e.target.value)} />
        <button
          type="button"
          className="dbg__btn dbg__btn--small"
          onClick={() => {
            if (key.trim()) setFlag(key.trim(), parseFlag(value));
            setKey('');
          }}
        >
          Ekle
        </button>
      </div>
      {entries.length === 0 && <p className="dbg__muted">Henüz flag yok.</p>}
      {entries.map(([k, v]) => (
        <div key={k} className="dbg__row">
          <span className="dbg__key">{k}</span>
          <div className="dbg__row-ctrl">
            <input
              key={String(v)}
              className="dbg__input dbg__input--val"
              defaultValue={String(v)}
              onBlur={(e) => setFlag(k, parseFlag(e.target.value))}
            />
            <button type="button" className="dbg__btn dbg__btn--small dbg__btn--danger" onClick={() => removeFlag(k)}>
              Sil
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

const VARIANTS: { label: string; params?: Record<string, unknown> }[] = [{ label: '' }];
const EXTRA: Partial<Record<string, { label: string; params: Record<string, unknown> }>> = {
  lockpick: { label: 'karanlık', params: { dark: true } },
  stealth: { label: 'takip', params: { mode: 'follow' } },
};

/** Mini oyunu doğrudan aç (sonucu zorlamak için oyunun altındaki debug butonları). */
function MiniTab({ onOpen }: { onOpen: () => void }) {
  const openSandbox = useGameStore((s) => s.openSandbox);
  const navigate = useGameStore((s) => s.navigate);
  const [difficulty, setDifficulty] = useState<1 | 2 | 3 | 4 | 5>(2);
  return (
    <>
      <button
        type="button"
        className="dbg__btn"
        onClick={() => {
          navigate('gallery');
          onOpen();
        }}
      >
        Galeri: karakterler, mekanlar, sunumlar, kapaklar
      </button>
      <div className="dbg__row">
        <span className="dbg__key">Zorluk</span>
        <div className="dbg__row-ctrl">
          {([1, 2, 3, 4, 5] as const).map((d) => (
            <button
              key={d}
              type="button"
              className={`dbg__btn dbg__btn--small${d === difficulty ? ' dbg__btn--danger' : ''}`}
              onClick={() => setDifficulty(d)}
            >
              {d}
            </button>
          ))}
        </div>
      </div>
      {MINIGAME_TYPES.map((type) =>
        [...VARIANTS, ...(EXTRA[type] ? [EXTRA[type]!] : [])].map((v) => (
          <button
            key={type + v.label}
            type="button"
            className="dbg__node"
            onClick={() => {
              openSandbox({ type, difficulty, params: v.params });
              onOpen();
            }}
          >
            {MINIGAMES[type].title}
            {v.label ? ` (${v.label})` : ''}
          </button>
        )),
      )}
    </>
  );
}

function SaveTab() {
  const resetAllSaves = useGameStore((s) => s.resetAllSaves);
  const newGame = useGameStore((s) => s.newGame);
  const navigate = useGameStore((s) => s.navigate);
  const game = useGameStore((s) => s.game);
  const [showJson, setShowJson] = useState(false);
  return (
    <>
      <button type="button" className="dbg__btn" onClick={newGame}>
        Yeni oyun (deneme kaydının üstüne)
      </button>
      <button
        type="button"
        className="dbg__btn dbg__btn--danger"
        onClick={() => {
          resetAllSaves();
          navigate('menu');
        }}
      >
        Tüm kayıtları sıfırla
      </button>
      {game && (
        <button type="button" className="dbg__btn" onClick={() => setShowJson((v) => !v)}>
          {showJson ? 'Durumu gizle' : 'Durumu göster (JSON)'}
        </button>
      )}
      {showJson && game && <pre className="dbg__json">{JSON.stringify({ ...game, events: undefined }, null, 2)}</pre>}
    </>
  );
}
