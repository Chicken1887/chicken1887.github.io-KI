/* Suche in Partien und Auswertungen, dazu Wikipedia und Recherche mit KI */
import { html, Icon, Knopf, toast, useState, useRef, useEffect, Leer } from './kern/ui.js';
import { liste } from './kern/store.js';
import { fmt, iso } from './kern/zeit.js';
import { wikiSuche } from './kern/quellen.js';
import { zeigQuelle } from './assistent.js';

const W = [
  ['partien', 'chess-knight', (x) => [x.ich === 'w' ? x.b?.n : x.w?.n, x.er], (x) => `Partie, ${fmt(iso(new Date(x.t < 1e12 ? x.t * 1000 : x.t)))}`, (x) => ['schach', 'partie', x.id]],
  ['berichte', 'heart-pulse', (x) => [x.titel, x.name, x.befund], (x) => (x.monat ? 'Zusammenfassung' : `Auswertung, ${fmt(x.id)}`), () => ['sport', 'koerper']],
];
export function Suche({ zu }) {
  const [q, s] = useState(''), [w, sw] = useState(null), r = useRef(); useEffect(() => { r.current?.focus(); }, []);
  const n = q.trim().toLowerCase(), t = n.length < 2 ? [] : W.flatMap(([k, i, f, u, z]) => liste(k).filter((x) => f(x).some((y) => String(y || '').toLowerCase().includes(n))).slice(0, 6).map((x) => ({ i, t: f(x)[0] || f(x)[1], u: u(x), z: z(x) })));
  return html`<form class="reihe eng" onSubmit=${(e) => { e.preventDefault(); if (n) wikiSuche(q, 5).then(sw).catch(() => toast('Wikipedia ist nicht erreichbar.', { art: 'warn' })); }}><input ref=${r} type="search" aria-label="Suchen" placeholder="Partien und Auswertungen suchen" value=${q} onInput=${(e) => { s(e.target.value); sw(null); }} /></form>
    <div class="liste">${t.map((x) => html`<button type="button" class="zeile" onClick=${() => { zu(); typeof x.z === 'function' ? x.z() : globalThis.tagwerk.gehe(...x.z); }}><${Icon} n=${x.i} /><div><b>${x.t}</b><small>${x.u}</small></div><${Icon} n="chevron-right" g=${18} /></button>`)}</div>
    ${n.length > 1 && !t.length && html`<${Leer} i="search">In deinen Einträgen steht dazu nichts.<//>`}
    ${n.length > 1 && html`<div class="reihe"><${Knopf} i="globe" onClick=${() => wikiSuche(q, 6).then(sw).catch(() => toast('Wikipedia ist nicht erreichbar.', { art: 'warn' }))}>Bei Wikipedia nachschlagen<//><${Knopf} i="sparkles" onClick=${() => { zu(); globalThis.tagwerk.assistent(location.hash.split('/')[1] === 'sport' ? 'sport' : 'schach', { text: q, modus: 'recherche', los: true }); }}>Mit KI recherchieren<//></div>`}
    ${w && html`<div class="liste">${w.map((x) => html`<button type="button" class="zeile" onClick=${() => zeigQuelle({ art: 'wiki', ...x })}><${Icon} n="book-open" /><div><b>${x.t}</b><small>${x.x.slice(0, 120)}</small></div></button>`)}${!w.length && html`<p class="leise">Kein Artikel gefunden.</p>`}</div>`}`;
}
