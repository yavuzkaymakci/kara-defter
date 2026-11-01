import { MiniGameHost } from '../minigames/MiniGameHost';
import { useGameStore } from '../state/gameStore';

/** Geliştirici menüsünden doğrudan açılan mini oyun denemesi (8.6). */
export function MiniGameScreen() {
  const sandbox = useGameStore((s) => s.sandbox);
  const openSandbox = useGameStore((s) => s.openSandbox);
  if (!sandbox) return null;
  return (
    <div className="screen no-touch">
      <MiniGameHost
        key={`${sandbox.type}-${sandbox.difficulty}-${JSON.stringify(sandbox.params ?? {})}`}
        type={sandbox.type}
        difficulty={sandbox.difficulty}
        params={sandbox.params}
        onComplete={() => openSandbox(null)}
      />
    </div>
  );
}
