import { motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { ChoiceList } from '../components/ChoiceList';
import { EventToasts } from '../components/EventToasts';
import { MenuButton } from '../components/MenuButton';
import { StatBar } from '../components/StatBar';
import { StoryBackground } from '../components/StoryBackground';
import { TextBox } from '../components/TextBox';
import { TimerBar } from '../components/TimerBar';
import { speakerName, story } from '../content/story';
import { findChapter, nextChapterId } from '../engine/story';
import { getCurrentNode, getNodeText, getVisibleChoices } from '../engine/storyEngine';
import type { GameState, MiniGameResult, StoryNode } from '../engine/types';
import { haptic } from '../platform/haptics';
import { useGameStore } from '../state/gameStore';
import './StoryScreen.css';

export function StoryScreen() {
  const game = useGameStore((s) => s.game);
  const navigate = useGameStore((s) => s.navigate);
  const consumeEvents = useGameStore((s) => s.consumeEvents);
  const [shake, setShake] = useState(false);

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

  return (
    <div className="screen story no-touch">
      {node ? <StoryBackground node={node} shake={shake} /> : <div className="story__plain-bg" />}
      <StatBar stats={game.stats} onMenu={() => navigate('menu')} />
      <EventToasts events={game.events} onConsumed={consumeEvents} />
      {node && <NodeView key={node.id} node={node} game={game} onShake={setShake} />}
      {game.location.kind === 'chapterEnd' && <ChapterEndView game={game} />}
      {game.location.kind === 'hub' && <HubPlaceholder />}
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
  const [skip, setSkip] = useState(false);
  const [textDone, setTextDone] = useState(false);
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

        {textDone && node.minigame && <MiniGamePlaceholder node={node} />}

        {canAdvance && (
          <button type="button" className={`story__continue${textDone ? ' is-ready' : ''}`} onClick={onTap} tabIndex={textDone ? 0 : -1}>
            <span>{node.goto === 'chapterEnd' ? 'Bölümü bitir' : 'Devam'} ▸</span>
          </button>
        )}
      </div>
    </>
  );
}

const MINIGAME_NAMES: Record<string, string> = {
  lockpick: 'Kilit Açma',
  cargo: 'Yük Yerleştirme',
  escape: 'Kaçış',
  stealth: 'Gizlenme',
  negotiation: 'Pazarlık',
  frequency: 'Frekans Yakalama',
};

/** Mini oyunlar 5. aşamada gelecek; o zamana kadar sonuç elle seçilir. */
function MiniGamePlaceholder({ node }: { node: StoryNode }) {
  const resolve = useGameStore((s) => s.resolveMiniGame);
  const results: [MiniGameResult, string][] = [
    ['success', 'Başarılı'],
    ['partial', 'Kısmen'],
    ['fail', 'Başarısız'],
  ];
  return (
    <div className="story__minigame" onClick={(e) => e.stopPropagation()}>
      <p>
        Mini oyun: <strong>{MINIGAME_NAMES[node.minigame!.type]}</strong> (5. aşamada gelecek). Sonucu seç:
      </p>
      <div className="story__minigame-row">
        {results.map(([r, label]) => (
          <MenuButton key={r} onClick={() => resolve(r)}>
            {label}
          </MenuButton>
        ))}
      </div>
    </div>
  );
}

function ChapterEndView({ game }: { game: GameState }) {
  const continueAfterChapter = useGameStore((s) => s.continueAfterChapter);
  const chapter = findChapter(story, game.chapterId);
  const hasNext = Boolean(nextChapterId(story, game.chapterId));
  return (
    <motion.div className="story__end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }}>
      <span className="story__end-label">Bölüm sonu</span>
      <h2>{chapter?.title}</h2>
      <p>Bölüm sonu ekranı (seçim özeti) 8. aşamada gelecek.</p>
      <MenuButton variant="primary" onClick={continueAfterChapter}>
        {hasNext ? 'Sonraki bölüm' : 'Ana menüye dön'}
      </MenuButton>
    </motion.div>
  );
}

function HubPlaceholder() {
  const continueAfterChapter = useGameStore((s) => s.continueAfterChapter);
  return (
    <div className="story__end">
      <span className="story__end-label">Gün Merkezi</span>
      <p>Serbest günler 6. aşamada gelecek.</p>
      <MenuButton variant="primary" onClick={continueAfterChapter}>
        Sonraki bölüme geç
      </MenuButton>
    </div>
  );
}
