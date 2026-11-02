import { useState } from 'react';
import { MenuButton } from '../components/MenuButton';
import { ScreenHeader } from '../components/ScreenHeader';
import { useGameStore, type TextSpeed } from '../state/gameStore';
import { versionLabel } from '../utils/version';
import './SettingsScreen.css';

const speeds: { id: TextSpeed; label: string }[] = [
  { id: 'slow', label: 'Yavaş' },
  { id: 'normal', label: 'Normal' },
  { id: 'fast', label: 'Hızlı' },
];

export function SettingsScreen() {
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const resetAllSaves = useGameStore((s) => s.resetAllSaves);
  const [confirmReset, setConfirmReset] = useState(false);

  const toggleEffects = () => updateSettings({ reducedEffects: !settings.reducedEffects });

  const toggleHaptics = () => {
    const next = !settings.haptics;
    updateSettings({ haptics: next });
    if (next) navigator.vibrate?.(30);
  };

  return (
    <div className="screen">
      <ScreenHeader title="Ayarlar" />

      <div className="settings scroll">
        <section className="settings__group">
          <h2>Metin hızı</h2>
          <div className="settings__segmented" role="radiogroup">
            {speeds.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={settings.textSpeed === s.id}
                className={settings.textSpeed === s.id ? 'is-active' : ''}
                onClick={() => updateSettings({ textSpeed: s.id })}
              >
                {s.label}
              </button>
            ))}
          </div>
        </section>

        <section className="settings__group">
          <h2>Titreşim</h2>
          <button type="button" className="settings__toggle" role="switch" aria-checked={settings.haptics} onClick={toggleHaptics}>
            <span>{settings.haptics ? 'Açık' : 'Kapalı'}</span>
            <span className="settings__switch" />
          </button>
          <p className="settings__hint">iPhone tarayıcıları titreşimi desteklemez; bu ayar orada etkisizdir.</p>
        </section>

        <section className="settings__group">
          <h2>Azaltılmış efekt</h2>
          <button type="button" className="settings__toggle" role="switch" aria-checked={settings.reducedEffects} onClick={toggleEffects}>
            <span>{settings.reducedEffects ? 'Açık' : 'Kapalı'}</span>
            <span className="settings__switch" />
          </button>
          <p className="settings__hint">Yağmur, sis, kayan katmanlar, titreme ve ışık titremesi kapanır. Eski telefonlarda ve hareket hassasiyetinde önerilir.</p>
        </section>

        <section className="settings__group">
          <h2>Ana ekrana ekle</h2>
          <p className="settings__hint">
            iPhone: Safari'de Paylaş → “Ana Ekrana Ekle”. Android: Chrome menüsü → “Ana ekrana ekle”. Oyun tam ekran ve
            çevrimdışı açılır.
          </p>
        </section>

        <section className="settings__group">
          <h2>Kayıtlar</h2>
          {confirmReset ? (
            <div className="settings__confirm">
              <MenuButton
                variant="danger"
                onClick={() => {
                  resetAllSaves();
                  setConfirmReset(false);
                }}
              >
                Evet, hepsini sil
              </MenuButton>
              <MenuButton onClick={() => setConfirmReset(false)}>Vazgeç</MenuButton>
            </div>
          ) : (
            <MenuButton variant="danger" onClick={() => setConfirmReset(true)}>
              Tüm kayıtları sil
            </MenuButton>
          )}
        </section>

        <p className="settings__version">{versionLabel()}</p>
      </div>
    </div>
  );
}
