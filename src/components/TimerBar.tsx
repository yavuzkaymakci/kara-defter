import { useEffect, useRef } from 'react';
import { haptic } from '../platform/haptics';
import './TimerBar.css';

interface Props {
  seconds: number;
  onTimeout: () => void;
}

/** Zamanlı seçimlerin geri sayım çubuğu (5.4). Her saniye kalp atışı titreşimi. */
export function TimerBar({ seconds, onTimeout }: Props) {
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  useEffect(() => {
    haptic('heartbeat');
    const beat = window.setInterval(() => haptic('heartbeat'), 1000);
    const end = window.setTimeout(() => onTimeoutRef.current(), seconds * 1000);
    return () => {
      window.clearInterval(beat);
      window.clearTimeout(end);
    };
  }, [seconds]);

  return (
    <div className="timerbar" role="timer" aria-label={`${seconds} saniye`}>
      <div className="timerbar__fill" style={{ animationDuration: `${seconds}s` }} />
    </div>
  );
}
