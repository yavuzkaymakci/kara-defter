import { motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { ChoiceList } from '../components/ChoiceList';
import { EventToasts, type MessageEvent } from '../components/EventToasts';
import { GameMenu } from '../components/GameMenu';
import { MenuButton } from '../components/MenuButton';
import { MessageCard } from '../components/MessageCard';
import { StatBar } from '../components/StatBar';
import { StoryBackground } from '../components/StoryBackground';
import { TextBox } from '../components/TextBox';
import { TimerBar } from '../components/TimerBar';
import { speakerName, story } from '../content/story';
import { hubSummary } from '../engine/hub';
import { findChapter, findNode } from '../engine/story';
import { getCurrentNode, getNodeText, getVisibleChoices } from '../engine/storyEngine';
import type { GameState, StoryNode } from '../engine/types';
import { MINIGAMES } from '../minigames';
import { MiniGameHost } from '../minigames/MiniGameHost';
import { haptic } from '../platform/haptics';
import { useGameStore } from '../state/gameStore';
import { formatMoney } from '../utils/format';
import { HubView } from './HubScreen';
import './StoryScreen.css';

export function StoryScreen() {
  const game = useGameStore((s) => s.game);
  const navigate = useGameStore((s) => s.navigate);
  const consumeEvents = useGameStore((s) => s.consumeEvents);
  const [shake, setShake] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [messages, setMessages] = useState<MessageEvent[]>([]);
  const onMessages = useCallback((m: MessageEvent[]) => setMessages((prev) => [...prev, ...m]), []);

  if (!game) {
    return (
      <div className="screen story-empty">
        <p>Kayıtlı bir oyun yok.</p>
        <MenuButton variant="primary" onClick={() => navigate('menu')}>
          Ana Menü
        </MenuButton>
      </div>
    );
  }

  const node = getCurrentNode(story, game);
  const where = game.location.kind;

  return (
    <div className="screen story no-touch">
      {node ? (
        <StoryBackground node={node} shake={shake} />
      ) : (
        <div className={`story__plain-bg${where === 'hub' ? ' story__plain-bg--hub' : ''}`} />
      )}
      <StatBar stats={game.stats} onMenu={() => setMenuOpen(true)} />
      <EventToasts events={game.events} onConsumed={consumeEvents} onMessages={onMessages} />
      {node && <NodeView key={node.id} node={node} game={game} onShake={setShake} />}
      {where === 'chapterEnd' && <ChapterEndView game={game} />}
      {where === 'hub' && <HubView game={game} />}
      {messages[0] && <MessageCard message={messages[0]} onClose={() => setMessages((m) => m.slice(1))} />}
      {menuOpen && <GameMenu onClose={() => setMenuOpen(false)} />}
    </div>
  );
}

interface NodeViewProps {
  node: StoryNode;
  game: GameState;
  /** Zamanlı seçim sırasında ekran hafifçe titrer (5.4). */
  onShake: (on: boolean) => void;
}

function NodeView({ node, game, onShake }: NodeViewProps) {
  const speed = useGameStore((s) => s.settings.textSpeed);
  const choose = useGameStore((s) => s.choose);
  const advance = useGameStore((s) => s.advance);
  const resolveMiniGame = useGameStore((s) => s.resolveMiniGame);
  const [skip, setSkip] = useState(false);
  const [textDone, setTextDone] = useState(false);
  const [playing, setPlaying] = useState(false);
  const onTextDone = useCallback(() => setTextDone(true), []);

  const text = getNodeText(node, game);
  const choices = node.choices?.length ? getVisibleChoices(node, game) : null;
  const canAdvance = !choices && !node.minigame;

  // Ekrana dokunmak: önce metni tamamlar, sonra (seçim yoksa) ilerler.
  const onTap = () => {
    if (!textDone) return setSkip(true);
    if (canAdvance) {
      haptic('tick');
      advance();
    }
  };

  const timed = Boolean(choices && node.timer && textDone);
  useEffect(() => {
    onShake(timed);
    return () => onShake(false);
  }, [timed, onShake]);

  const mg = node.minigame;

  return (
    <>
      <div className="story__tap" onClick={onTap} />
      <div className="story__bottom">
        <TextBox text={text} speaker={speakerName(node.speaker)} speed={speed} skip={skip} onDone={onTextDone} />

        {textDone && choices && (
          <div className="story__choices">
            {node.timer && <TimerBar seconds={node.timer.seconds} onTimeout={() => choose(node.timer!.timeoutChoiceId, true)} />}
            <ChoiceList choices={choices} onChoose={(id) => choose(id)} />
          </div>
        )}

        {textDone && mg && (
          <MenuButton variant="primary" onClick={() => setPlaying(true)}>
            {MINIGAMES[mg.type].title} · Başla
          </MenuButton>
        )}

        {canAdvance && (
          <button type="button" className={`story__continue${textDone ? ' is-ready' : ''}`} onClick={onTap} tabIndex={textDone ? 0 : -1}>
            <span>{node.goto === 'chapterEnd' ? 'Bölümü bitir' : 'Devam'} ▸</span>
          </button>
        )}
      </div>

      {playing && mg && (
        <MiniGameHost type={mg.type} difficulty={mg.difficulty} params={mg.params} onComplete={(result, score) => resolveMiniGame(result, score)} />
      )}
    </>
  );
}

function ChapterEndView({ game }: { game: GameState }) {
  const continueAfterChapter = useGameStore((s) => s.continueAfterChapter);
  const chapter = findChapter(story, game.chapterId);
  const { nextChapter, daysUntilChapter } = hubSummary(story, game);
  // Hub'a geçişte ertesi sabah olur; "1 gün sonra" bölüm doğrudan başlar.
  const label = !nextChapter ? 'Ana menüye dön' : daysUntilChapter > 1 ? 'Gün Merkezi' : 'Sonraki bölüm';
  const decisions = chapterDecisions(game);
  return (
    <motion.div className="story__end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }}>
      <span className="story__end-label">{nextChapter ? 'Bölüm sonu' : 'Sezon 1 sonu'}</span>
      <h2>{chapter?.title}</h2>
      {decisions.length > 0 && (
        <ul className="story__decisions">
          {decisions.map((d, i) => (
            <motion.li
              key={i}
              className={d.remembered ? 'is-remembered' : ''}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 + i * 0.12 }}
            >
              {d.text}
            </motion.li>
          ))}
        </ul>
      )}
      <p className="story__end-stats">
        Gün {game.stats.day} · Cepte {formatMoney(game.stats.money)} · Borç {formatMoney(game.stats.debt)}
      </p>
      {nextChapter ? (
        <p>Sıradaki: {nextChapter.title}</p>
      ) : (
        <p>Kara Defter'in ilk sezonu burada bitiyor. Hikaye devam edecek.</p>
      )}
      <MenuButton variant="primary" onClick={continueAfterChapter}>
        {label}
      </MenuButton>
    </motion.div>
  );
}

/** Bölüm sonu özeti (7.1): bu bölümde verilen kararlar; "hatırlanacak" olanlar işaretli. */
function chapterDecisions(game: GameState): { text: string; remembered: boolean }[] {
  return game.choiceLog
    .filter((c) => c.chapterId === game.chapterId)
    .flatMap((c) => {
      const node = findNode(story, c.nodeId);
      const choice = node?.choices?.find((x) => x.id === c.choiceId);
      if (!node || !choice || (node.choices?.length ?? 0) < 2) return [];
      const text = c.timedOut ? `Süre doldu: ${choice.text === '...' ? 'sustun' : choice.text}` : choice.text === '...' ? 'Sustun.' : choice.text;
      return [{ text, remembered: Boolean(choice.effects?.some((e) => e.type === 'remember')) }];
    })
    .slice(-6);
}
