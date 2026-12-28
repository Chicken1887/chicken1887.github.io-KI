/* Karten ein- und ausblenden, sortieren und einzeln einstellen */
import { html, Knopf, Icon, Schalter, Feld, Wahl, dialog, cx, useState } from './ui.js';
import { SPORTARTEN } from './plan.js';
import { wert, setWert } from './store.js';

export const Auswahl = ({ l, aus, tun }) => html`<div class="reihe">${l.map(([k, t]) => html`<button type="button" class="chip" key=${k} aria-pressed=${!aus.includes(k)} onClick=${() => tun(aus.includes(k) ? aus.filter((x) => x !== k) : [...aus, k])}>${t}</button>`)}</div>`;

/* l: [[Schlüssel, Name]], in der gezeigten Reihenfolge */
export function KartenWahl({ l, aus, set }) {
  const o = l.map((x) => x[0]), tausch = (i, j) => { const n = [...o]; [n[i], n[j]] = [n[j], n[i]]; set({ o: n }); };
  return html`<div class="liste">${l.map(([k, t], i) => html`<div class="zeile" key=${k}><${Schalter} an=${!aus.includes(k)} tun=${(x) => set({ aus: x ? aus.filter((y) => y !== k) : [...aus, k] })}>${t}<//><span style="flex:1"></span><${Knopf} art="nur klein still" i="arrow-up" aria-label=${`${t} nach oben`} disabled=${!i} onClick=${() => tausch(i, i - 1)} /><${Knopf} art="nur klein still" i="arrow-down" aria-label=${`${t} nach unten`} disabled=${i === l.length - 1} onClick=${() => tausch(i, i + 1)} /></div>`)}</div>`;
}
export const REITER = {};      // wird vom Kopf gefüllt: Bereich -> [[Schlüssel, Name]]
/* Die Sportart bestimmt, welche Studien zur Gesundheit gesucht werden */
export function InhaltWahl() {
  const w = wert('sportart', 'Sport'), [frei, sf] = useState(!['Sport', ...SPORTARTEN].includes(w));
  return html`<div class="formular"><${Feld} name="Hauptsportart" hinweis="Danach richten sich die Studien"><${Wahl} value=${frei ? '*' : w} onChange=${(e) => { const x = e.target.value; sf(x === '*'); if (x !== '*') setWert('sportart', x); }} optionen=${[['Sport', 'Keine bestimmte'], ...SPORTARTEN.map((x) => [x, x]), ['*', 'Etwas anderes …']]} /><//>${frei && html`<${Feld} name="Eigener Name"><input maxlength="20" value=${SPORTARTEN.includes(w) || w === 'Sport' ? '' : w} onChange=${(e) => e.target.value.trim() && setWert('sportart', e.target.value.trim())} /><//>`}</div>`;
}
const bestand = {};
const ordnung = (b) => { const w = { o: [], aus: [], ...wert('anp.' + b, {}) }, alle = bestand[b] || []; const o = w.o.filter((k) => alle.includes(k)); if (!o.length) return { o: [...alle], aus: w.aus };
  /* Neue Karten kommen an ihren vorgesehenen Platz, nicht ans Ende */
  alle.forEach((k, i) => { if (!o.includes(k)) o.splice(i ? o.indexOf(alle[i - 1]) + 1 : 0, 0, k); }); return { o, aus: w.aus }; };
function BereichDialog({ zu, b }) {
  const { o, aus } = ordnung(b), R = (REITER[b] || []).filter((x) => x[0]), ra = wert('reiterAus', {});
  return html`${b === 'sport' && html`<${InhaltWahl} />`}${R.length > 0 && html`<div class="feld"><span>Seiten in den Reitern</span><${Auswahl} l=${R} aus=${ra[b] || []} tun=${(x) => setWert('reiterAus', { ...ra, [b]: x })} /></div>`}<h4>Karten der Übersicht</h4><p class="leise">Blende Karten aus oder ändere die Reihenfolge. Es geht nichts verloren.</p><${KartenWahl} l=${o.map((k) => [k, k])} aus=${aus} set=${(x) => setWert('anp.' + b, { o, aus, ...x })} /><div class="finfuss"><${Knopf} art="haupt-k" onClick=${() => zu()}>Fertig<//><${Knopf} art="still" onClick=${() => { setWert('anp.' + b, {}); setWert('reiterAus', { ...wert('reiterAus', {}), [b]: [] }); }}>Standard wiederherstellen<//></div>`;
}
export const AnpassenKnopf = ({ tun, b = 'Allgemein' }) => html`<div class="anpassen"><${Knopf} i="sliders-horizontal" onClick=${tun}>Seite anpassen<//><${Knopf} art="still" i="lightbulb" onClick=${() => import('../bereiche/vorschlag.js').then((m) => m.vorschlagDialog(b))}>Vorschlag machen<//></div>`;
/* Raster einer Bereichsübersicht: Karten werden an ihrem Titel erkannt */
export function Raster({ b, class: c, children }) {
  const l = [children].flat(9).filter((x) => x && typeof x === 'object'), T = (x) => x.props?.titel; bestand[b] = [...new Set([...(bestand[b] || []), ...l.map(T).filter(Boolean)])];
  const { o, aus } = ordnung(b), zeig = [...l].filter((x) => !aus.includes(T(x))).sort((x, y) => o.indexOf(T(x)) - o.indexOf(T(y)));
  return html`<div class=${cx('raster', c)}>${zeig.map((x) => html`<div class="zelle" key=${T(x)}>${x}</div>`)}</div><${AnpassenKnopf} b=${b === 'sport' ? 'Gesundheit' : 'Schach'} tun=${() => dialog('Seite anpassen', BereichDialog, { p: { b } })} />`;
}
