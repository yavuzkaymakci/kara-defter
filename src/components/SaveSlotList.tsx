import { useState } from 'react';
import { SLOT_COUNT, useGameStore } from '../state/gameStore';
import './SaveSlotList.css';

interface Props {
  mode: 'save' | 'load';
  onDone?: () => void;
}

function formatTime(ts: number) {
  return new Date(ts).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

/** 3 kayıt yuvası (5.5). Kaydetmede dolu yuvanın üstüne yazmak onay ister. */
export function SaveSlotList({ mode, onDone }: Props) {
  const slots = useGameStore((s) => s.slots);
  const saveToSlot = useGameStore((s) => s.saveToSlot);
  const loadSlot = useGameStore((s) => s.loadSlot);
  const deleteSlot = useGameStore((s) => s.deleteSlot);
  const [confirm, setConfirm] = useState<number | null>(null);
  const [saved, setSaved] = useState<number | null>(null);

  return (
    <div className="slots">
      {Array.from({ length: SLOT_COUNT }, (_, i) => {
        const slot = slots[i];
        const asking = confirm === i;
        return (
          <div key={i} className={`slot${slot ? '' : ' slot--empty'}`}>
            <button
              type="button"
              className="slot__main"
              disabled={mode === 'load' && !slot}
              onClick={() => {
                if (mode === 'load') {
                  loadSlot(i);
                  return onDone?.();
                }
                if (slot && !asking) return setConfirm(i);
                saveToSlot(i);
                setConfirm(null);
                setSaved(i);
              }}
            >
              <span className="slot__num">{i + 1}</span>
              <span className="slot__text">
                {asking ? (
                  <strong>Üstüne yazılsın mı? Tekrar dokun.</strong>
                ) : saved === i ? (
                  <strong>Kaydedildi</strong>
                ) : slot ? (
                  <>
                    <strong>{slot.label}</strong>
                    <small>{formatTime(slot.savedAt)}</small>
                  </>
                ) : (
                  <strong>Boş yuva</strong>
                )}
              </span>
            </button>
            {mode === 'load' && slot && (
              <button type="button" className="slot__delete" aria-label={`Yuva ${i + 1}'i sil`} onClick={() => deleteSlot(i)}>
                ✕
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
