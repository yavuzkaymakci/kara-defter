import { ScreenHeader } from './ScreenHeader';

interface Props {
  title: string;
  note: string;
}

/** Henüz yapılmamış ekranlar için geçici iskelet. */
export function PlaceholderScreen({ title, note }: Props) {
  return (
    <div className="screen no-touch">
      <ScreenHeader title={title} />
      <p style={{ color: 'var(--c-text-dim)', margin: 0 }}>{note}</p>
    </div>
  );
}
