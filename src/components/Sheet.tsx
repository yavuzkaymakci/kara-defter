import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import './Sheet.css';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Alttan açılan panel: başparmakla ulaşılan menüler için. Arka plana dokunmak kapatır. */
export function Sheet({ title, onClose, children }: Props) {
  return (
    <div
      className="sheet"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <motion.div
        className="sheet__body"
        onClick={(e) => e.stopPropagation()}
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
        <div className="sheet__grip" aria-hidden="true" />
        <h3 className="sheet__title">{title}</h3>
        {children}
      </motion.div>
    </div>
  );
}
