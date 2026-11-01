import type { Stats } from '../engine/types';
import { formatMoney, formatMoneyShort } from '../utils/format';
import './StatBar.css';

interface Props {
  stats: Stats;
  onMenu: () => void;
}

/** Hikaye ekranının üst çubuğu: menü, gün sayacı, para, borç ve dikkat (heat) göstergesi. */
export function StatBar({ stats, onMenu }: Props) {
  const heatLevel = stats.heat >= 70 ? 'high' : stats.heat >= 40 ? 'mid' : 'low';
  return (
    <header className="statbar" onClick={(e) => e.stopPropagation()}>
      <div className="statbar__row">
        <button type="button" className="statbar__menu" onClick={onMenu} aria-label="Menü">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>

        <div className="statbar__day" aria-label={`Gün ${stats.day} / 30`}>
          <span className="statbar__label">Gün</span>
          <span className="statbar__day-num">
            {stats.day}
            <small>/30</small>
          </span>
        </div>

        <div className="statbar__money">
          <span aria-label={`Para ${formatMoney(stats.money)}`}>{formatMoney(stats.money)}</span>
          <span className="statbar__debt" aria-label={`Borç ${formatMoney(stats.debt)}`}>
            Borç {formatMoneyShort(stats.debt)}
          </span>
        </div>
      </div>

      <div className={`statbar__heat heat-${heatLevel}`} aria-label={`Dikkat ${stats.heat} / 100`}>
        <span className="statbar__label">Dikkat</span>
        <div className="statbar__heat-track">
          <div className="statbar__heat-fill" style={{ transform: `scaleX(${stats.heat / 100})` }} />
        </div>
      </div>
    </header>
  );
}
