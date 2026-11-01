import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { story } from '../content/story';
import type { EngineEvent } from '../engine/types';
import { haptic } from '../platform/haptics';
import './EventToasts.css';

type ToastKind = 'remember' | 'recall' | 'notebook' | 'day' | 'danger';

interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  text?: string;
}

const TOAST_MS = 3400;

let nextId = 1;

function toToast(e: EngineEvent): Omit<Toast, 'id'> | null {
  switch (e.type) {
    case 'remember':
      return { kind: 'remember', title: 'Bu seçim hatırlanacak.', text: e.text };
    case 'recall':
      return { kind: 'recall', title: e.text };
    case 'notebook': {
      const entry = story.notebook.find((n) => n.id === e.entryId);
      return { kind: 'notebook', title: 'Deftere yeni bir sayfa', text: entry?.title };
    }
    case 'dayAdvanced':
      return { kind: 'day', title: `Gün ${e.day}` };
    case 'heatOverflow':
      return { kind: 'danger', title: 'Fazla dikkat çektin.' };
    case 'haptic':
    case 'message': // Hub ekranı kart olarak gösterir
      return null;
  }
}

export type MessageEvent = Extract<EngineEvent, { type: 'message' }>;

interface Props {
  events: EngineEvent[];
  onConsumed: () => void;
  /** Hub kartları (type: 'message') toast değil, ayrı kart olarak gösterilir. */
  onMessages?: (messages: MessageEvent[]) => void;
}

/**
 * Motor olaylarını bildirim ve titreşime çevirir, sonra store'dan temizletir.
 * Aynı olay dizisi iki kez işlenmesin diye (React StrictMode) işlenen diziler hatırlanır.
 */
export function EventToasts({ events, onConsumed, onMessages }: Props) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const handled = useRef(new WeakSet<EngineEvent[]>());

  useEffect(() => {
    if (events.length === 0 || handled.current.has(events)) return;
    handled.current.add(events);

    const fresh: Toast[] = [];
    for (const e of events) {
      if (e.type === 'haptic') haptic(e.style);
      if (e.type === 'heatOverflow') haptic('heavy');
      if (e.type === 'remember') haptic('light');
      const t = toToast(e);
      if (t) fresh.push({ ...t, id: nextId++ });
    }
    const msgs = events.filter((e): e is MessageEvent => e.type === 'message');
    if (msgs.length) onMessages?.(msgs);
    if (fresh.length) {
      setToasts((prev) => [...prev, ...fresh].slice(-3));
      const ids = new Set(fresh.map((t) => t.id));
      window.setTimeout(() => setToasts((prev) => prev.filter((t) => !ids.has(t.id))), TOAST_MS);
    }
    onConsumed();
  }, [events, onConsumed, onMessages]);

  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            className={`toast toast--${t.kind}`}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
          >
            <strong>{t.title}</strong>
            {t.text && <span>{t.text}</span>}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
