import type { ButtonHTMLAttributes } from 'react';
import './MenuButton.css';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
}

/** Başparmakla rahat dokunulan, en az 56px yüksekliğinde buton. */
export function MenuButton({ variant = 'secondary', className = '', ...rest }: Props) {
  return <button type="button" className={`menu-btn menu-btn--${variant} ${className}`} {...rest} />;
}
