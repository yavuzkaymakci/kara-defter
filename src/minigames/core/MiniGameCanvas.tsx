import { useEffect, useRef } from 'react';
import type { MiniGame, MiniGameOutcome } from './types';

interface Props {
  game: MiniGame;
  onFinish: (outcome: MiniGameOutcome) => void;
}

/**
 * Mini oyunun canvas'ı: devicePixelRatio ölçekleme, boyut takibi, requestAnimationFrame döngüsü
 * ve Pointer Events (pointer capture ile parmak canvas dışına kaysa da izlenir).
 */
export function MiniGameCanvas({ game, onFinish }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      game.resize(width, height);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let raf = 0;
    let last = performance.now();
    let finished = false;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!finished) game.update(dt);
      ctx.clearRect(0, 0, width, height);
      game.render(ctx, width, height);
      if (!finished && game.outcome) {
        finished = true;
        // Son kare görünsün diye kısa bir bekleme.
        window.setTimeout(() => onFinishRef.current(game.outcome!), 450);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const point = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return [e.clientX - rect.left, e.clientY - rect.top] as const;
    };
    const down = (e: PointerEvent) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      if (!finished) game.pointerDown?.(...point(e));
    };
    const move = (e: PointerEvent) => {
      if (!finished) game.pointerMove?.(...point(e));
    };
    const up = (e: PointerEvent) => {
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      if (!finished) game.pointerUp?.(...point(e));
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
    };
  }, [game]);

  return <canvas ref={canvasRef} className="minigame-canvas" />;
}
