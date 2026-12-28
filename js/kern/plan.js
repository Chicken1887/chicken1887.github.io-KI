/* Was die Gesundheit vom Kalender braucht: freie Tage in Bayern, Sportart und Trainingszeiten */
import { liste, wert } from './store.js';
import { useQuelle, ferien } from './quellen.js';

export const useFerien = () => useQuelle('ferien:DE-BY', () => ferien(), { alle: 86400, titel: 'Ferien und Feiertage' });
export const freiAm = (q, tag) => { const d = q?.d; if (!d) return null; return d.feiertage.find((f) => tag >= f.von && tag <= f.bis) || d.ferien.find((f) => tag >= f.von && tag <= f.bis) || null; };
export const useKalender = () => ({ fer: useFerien() });
export const SPORTARTEN = ['Fußball', 'Tennis', 'Joggen', 'Basketball', 'Handball', 'Volleyball', 'Tischtennis', 'Badminton', 'Hockey', 'Eishockey', 'Schwimmen', 'Radfahren', 'Leichtathletik', 'Turnen', 'Klettern', 'Ski'];
export const sportart = () => wert('sportart', 'Sport');
export const summeProTag = (k, f = (x) => x.min) => { const o = {}; for (const x of liste(k)) if (x.tag) o[x.tag] = (o[x.tag] || 0) + (f(x) || 0); return o; };
