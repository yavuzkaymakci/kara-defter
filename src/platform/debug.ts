// Geliştirici menüsü (8.6) yalnızca yerel geliştirmede ya da adrese ?debug=1 eklenince açılır.
// Bir kez açılınca localStorage'da hatırlanır; ?debug=0 ile kapatılır. Normal test edenler görmez.

const KEY = 'kara-defter-debug';

function readFlag(): boolean {
  if (import.meta.env.DEV) return true;
  try {
    const param = new URLSearchParams(window.location.search).get('debug');
    if (param === '1') localStorage.setItem(KEY, '1');
    if (param === '0') localStorage.removeItem(KEY);
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export const debugEnabled = readFlag();
