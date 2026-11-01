import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { installMobileGuards } from './platform/mobileGuards';
import './theme/fonts';
import './theme/global.css';

installMobileGuards();

// Yeni sürüm yayınlandığında service worker kendini günceller ve sayfayı yeniler.
// Oyun durumu her sahnede otomatik kaydedildiği için yenileme ilerlemeyi kaybettirmez.
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
