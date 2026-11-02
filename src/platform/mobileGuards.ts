// CSS'in tek başına yetmediği yerler için tarayıcı hareketlerini engeller.
// iOS Safari `user-scalable=no` ayarını yok sayar ve eski sürümler `overscroll-behavior`'ı desteklemez.

const SCROLL_SELECTOR = '.scroll, .scroll-x';

export function installMobileGuards(): void {
  const prevent = (e: Event) => e.preventDefault();

  // iOS'ta iki parmakla zoom
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(type, prevent, { passive: false });
  }

  // Kaydırılabilir alan dışında sayfa kaydırma, çekerek yenileme ve çoklu dokunma zoom'u.
  // Canvas mini oyunları Pointer Events kullandığı için bundan etkilenmez.
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 1) {
        e.preventDefault();
        return;
      }
      const target = e.target instanceof Element ? e.target : null;
      if (!target?.closest(SCROLL_SELECTOR)) e.preventDefault();
    },
    { passive: false },
  );

  // Çift dokunma zoom'u (eski iOS) ve uzun basma menüsü
  document.addEventListener('dblclick', prevent, { passive: false });
  document.addEventListener('contextmenu', prevent);
}
