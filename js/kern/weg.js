/* Löschen, das sich kurz danach zurücknehmen lässt. E: [[Sammlung, id], …], was: Text für die Meldung */
import { toast } from './ui.js';
import { hole, setze, loesche } from './store.js';
export function entferne(E, was) {
  const alt = E.map(([k, id]) => [k, hole(k, id)]).filter((x) => x[1]); alt.forEach(([k, x]) => loesche(k, x.id));
  if (alt.length) toast(`${was} gelöscht`, { knopf: 'Rückgängig', ms: 8000, tun: () => alt.forEach(([k, x]) => setze(k, x)) });
}
