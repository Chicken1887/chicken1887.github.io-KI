/* Bildschirm anlassen, solange etwas läuft, zum Beispiel die Analyse von Partien */
let w = null; export async function wach(an) { try { if (an && !w) { w = await navigator.wakeLock?.request('screen'); w?.addEventListener('release', () => (w = null)); } else if (!an) { await w?.release(); w = null; } } catch {} }
