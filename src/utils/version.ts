/** Ana menünün köşesindeki sürüm etiketi: "v0.1.0 · 01.11.2026 23:40 · a1b2c3d" */
export function versionLabel(): string {
  const date = new Date(__BUILD_DATE__).toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const parts = [`v${__APP_VERSION__}`, date];
  if (__COMMIT__) parts.push(__COMMIT__);
  if (import.meta.env.DEV) parts.push('dev');
  return parts.join(' · ');
}
