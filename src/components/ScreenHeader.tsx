import { useGameStore, type ScreenId } from '../state/gameStore';
import './ScreenHeader.css';

interface Props {
  title: string;
  back?: ScreenId;
}

export function ScreenHeader({ title, back = 'menu' }: Props) {
  const navigate = useGameStore((s) => s.navigate);
  return (
    <header className="screen-header">
      <button type="button" className="screen-header__back" onClick={() => navigate(back)} aria-label="Geri">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <h1 className="screen-header__title">{title}</h1>
    </header>
  );
}
