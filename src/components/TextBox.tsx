import { useEffect, useRef, useState } from 'react';
import type { TextSpeed } from '../state/gameStore';
import './TextBox.css';

/** Harf başına milisaniye. */
const MS_PER_CHAR: Record<TextSpeed, number> = { slow: 45, normal: 26, fast: 11 };

interface Props {
  text: string;
  speaker: string | null;
  speed: TextSpeed;
  /** true olunca metin anında tamamlanır (oyuncu dokundu). */
  skip: boolean;
  onDone: () => void;
}

/** Daktilo efektli metin kutusu. Dokunma ile tamamlama üst bileşende yönetilir (`skip`). */
export function TextBox({ text, speaker, speed, skip, onDone }: Props) {
  const [shown, setShown] = useState(0);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    doneRef.current = false;
    setShown(0);
    if (reducedMotion) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const n = Math.min(text.length, Math.floor((now - start) / MS_PER_CHAR[speed]));
      setShown(n);
      if (n < text.length) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, speed, reducedMotion]);

  const complete = skip || reducedMotion || shown >= text.length;

  useEffect(() => {
    if (complete && !doneRef.current) {
      doneRef.current = true;
      onDoneRef.current();
    }
  }, [complete]);

  return (
    <div className="textbox" aria-live="polite">
      {speaker && <div className="textbox__speaker">{speaker}</div>}
      <p className="textbox__text" aria-label={text}>
        <span aria-hidden="true">{complete ? text : text.slice(0, shown)}</span>
        {/* Görünmeyen kalan metin, kutunun yüksekliğinin yazarken zıplamasını önler. */}
        {!complete && (
          <span className="textbox__ghost" aria-hidden="true">
            {text.slice(shown)}
          </span>
        )}
      </p>
    </div>
  );
}
