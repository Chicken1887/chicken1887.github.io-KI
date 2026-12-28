/* Löschen, das sich kurz danach zurücknehmen lässt. E: [[Sammlung, id], …], was: Text für die Meldung */
import { html, Knopf, Sicher, toast, useState } from './ui.js';
import { hole, setze, loesche } from './store.js';
export function entferne(E, was) {
  const alt = E.map(([k, id]) => [k, hole(k, id)]).filter((x) => x[1]); alt.forEach(([k, x]) => loesche(k, x.id));
  if (alt.length) toast(`${was} gelöscht`, { knopf: 'Rückgängig', ms: 8000, tun: () => alt.forEach(([k, x]) => setze(k, x)) });
}

/* Mehrere auswählen: w = useAuswahl(), Einträge bekommen class=${w.k(id)} und rufen beim Antippen w.tippe(id) */
export function useAuswahl() {
  const [m, s] = useState(null), an = !!m;
  return { an, n: m?.size || 0, ids: [...(m || [])], da: (id) => !!m?.has(id), k: (id) => (an ? (m.has(id) ? 'wbar ausg' : 'wbar') : ''), start: () => s(new Set()), ende: () => s(null), alle: (l) => s(new Set(l)), tippe: (id) => { const n = new Set(m); n.has(id) ? n.delete(id) : n.add(id); s(n); } };
}
export const AuswahlKnopf = ({ w }) => !w.an && html`<${Knopf} art="klein still" i="trash-2" onClick=${w.start}>Löschen<//>`;
/* ids: alle gerade sichtbaren, name: (n) => '3 Stücke', tun(ids) löscht */
export function AuswahlLeiste({ w, ids, name, tun, children }) {
  if (!w.an) return null; const L = w.ids.filter((x) => ids.includes(x)), alle = L.length === ids.length;
  return html`<section class="karte klebt ausw" role="group" aria-label="Löschen"><div class="reihe zw"><b role="status">${L.length ? `${name(L.length)} gewählt` : 'Tippe an, was weg soll'}</b><${Knopf} art="klein still" onClick=${() => (alle ? w.alle([]) : w.alle(ids))}>${alle ? 'Keine' : 'Alle'}<//></div>${L.length > 0 && children}<div class="reihe"><${Sicher} frage=${`${name(L.length)} löschen?`} disabled=${!L.length} tun=${async () => { await tun(L); w.ende(); }}>Löschen<//><${Knopf} art="still" onClick=${w.ende}>Abbrechen<//></div></section>`;
}
