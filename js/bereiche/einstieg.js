/* Beim ersten Öffnen eines Bereichs: kurz auf sich zuschneiden. Alles lässt sich später unter „Seite anpassen“ oder in den Einstellungen ändern */
import { html, Icon, Knopf, Feld, Wahl, Segment, dialog, useState } from '../kern/ui.js';
import { wert, setWert } from '../kern/store.js';
import { SPORTARTEN } from '../kern/plan.js';
import { konto } from '../kern/konto.js';
import { INSTRUMENTE } from '../kern/anpassen.js';
import { Kopf } from '../app.js';
import { OrtWahl, FensterDialog } from './heute.js';
import { NameFeld } from './schach.js';
import { PlanWahl } from './planwahl.js';
export const fertig = (b) => !!wert('ein.' + b);
const Kachel = ({ i, t, x, an, tun }) => html`<button type="button" class="ekachel" aria-pressed=${an} onClick=${tun}><${Icon} n=${i} g=${34} /><b>${t}</b>${x && html`<small>${x}</small>`}</button>`;
const Mehr = ({ l, w, tun, name }) => { const [frei, sf] = useState(!!w && !l.includes(w)); return html`<div class="formular"><${Feld} name=${name}><${Wahl} value=${frei ? '*' : l.includes(w) ? w : ''} onChange=${(e) => { const x = e.target.value; sf(x === '*'); tun(x === '*' ? '' : x); }} optionen=${[['', 'Auswählen'], ...l.map((x) => [x, x]), ['*', 'Etwas anderes …']]} /><//>${frei && html`<${Feld} name="Eigener Name"><input maxlength="20" value=${w} onInput=${(e) => tun(e.target.value)} /><//>`}</div>`; };

function Sport({ weiter }) {
  const [s, ss] = useState(''), H = [['Fußball', 'goal', 'Spielplan, Tabelle, Gegner'], ['Tennis', 'trophy', 'Spielplan, Tabelle, Matches'], ['Joggen', 'footprints', 'Kilometer, Tempo, Läufe']], ok = s.trim();
  return html`<h2>Welchen Sport machst du?</h2><div class="ekacheln">${H.map(([n, i, x]) => html`<${Kachel} i=${i} t=${n} x=${x} an=${s === n} tun=${() => ss(n)} />`)}</div><${Mehr} name="Oder ein anderer Sport" l=${SPORTARTEN.filter((x) => !H.some((h) => h[0] === x))} w=${H.some((h) => h[0] === s) ? '' : s} tun=${ss} />
    ${s === 'Tennis' && html`<p class="leise">Spielst du in Bayern, kannst du danach deine Mannschaft vom BTV verbinden. Dann kommen Spieltage und Tabelle von selbst.</p>`}${s === 'Fußball' && html`<p class="leise">Spielst du in Bayern, kannst du danach deine Mannschaft vom BFV verbinden. Dann kommen Spielplan und Tabelle von selbst.</p>`}<${Weiter} ok=${ok} tun=${() => { setWert('sportart', ok); weiter(); }} />`;
}
function Musik({ weiter }) {
  const [s, ss] = useState(''), [n, sn] = useState('Anfänger'), H = [['Klavier', 'piano'], ['Gitarre', 'music'], ['Schlagzeug', 'drum'], ['Gesang', 'mic']], ok = s.trim();
  return html`<h2>Was spielst du?</h2><div class="ekacheln vier">${H.map(([x, i]) => html`<${Kachel} i=${i} t=${x} an=${s === x} tun=${() => ss(x)} />`)}</div><${Mehr} name="Oder ein anderes Instrument" l=${INSTRUMENTE.filter((x) => !H.some((h) => h[0] === x))} w=${H.some((h) => h[0] === s) ? '' : s} tun=${ss} />
    <div class="feld"><span>Wie weit bist du?</span><${Segment} name="Dein Stand" wert=${n} tun=${sn} optionen=${[['Anfänger', 'Anfang'], ['mittleres Niveau', 'Mittel'], ['fortgeschritten', 'Fortgeschritten']]} /></div><${Weiter} ok=${ok} tun=${() => { setWert('instrument', ok); setWert('niveau', n); weiter(); }} ohne=${() => { setWert('instrument', 'kein Instrument'); weiter(); }} text="Ich spiele nichts" />`;
}
const Schach = ({ weiter }) => html`<h2>Welches Konto bei Chess.com?</h2><p>Die Seite holt deine öffentlichen Partien und analysiert sie auf deinem Gerät. Ein Passwort brauchst du nicht.</p><${NameFeld} fertig=${weiter} /><${Weiter} ok tun=${weiter} />`;
const Schule = ({ weiter }) => html`<h2>Welcher Stundenplan soll erscheinen?</h2><${PlanWahl} /><${Weiter} ok tun=${weiter} />`;
function Heute({ weiter }) {
  const F = wert('bus', {}).fenster || [], W = [['bus', 'Bus und Bahn', 'bus'], ['wetter', 'Wetter', 'cloud-sun'], ['plan', 'Tagesplan', 'calendar'], ['todos', 'To-dos', 'list-todo'], ['news', 'Nachrichten', 'newspaper']], [aus, sa] = useState([]);
  return html`<h2>Was willst du morgens sehen?</h2><div class="ekacheln vier">${W.map(([k, t, i]) => html`<${Kachel} i=${i} t=${t} an=${!aus.includes(k)} tun=${() => sa(aus.includes(k) ? aus.filter((x) => x !== k) : [...aus, k])} />`)}</div>
    ${!aus.includes('wetter') && html`<h3>Dein Ort für das Wetter</h3>${wert('ort') && html`<p class="fett"><${Icon} n="check" g=${18} class="inl" /> ${wert('ort').name}</p>`}<${OrtWahl} />`}
    ${!aus.includes('bus') && html`<h3>Deine Verbindung</h3><p class="leise">Wähle Haltestelle, Linie, Richtung und Uhrzeit. Das geht für alles, was im Münchner Verkehrsverbund (MVV) fährt.</p>${F.map((f) => html`<div class="zeile" key=${f.id}><span class="linie">${f.linie}</span><div><b>${f.stopName}</b><small>Richtung ${f.richtung}, ${f.von} bis ${f.bis}</small></div></div>`)}<div class="reihe"><${Knopf} i="plus" onClick=${() => dialog('Zeitfenster', FensterDialog)}>${F.length ? 'Noch eine' : 'Verbindung einrichten'}<//></div>${!konto() && html`<p class="leise klein">Echte Verspätungen beim Bus siehst du mit Konto und Einladung, sonst den Fahrplan.</p>`}`}
    <${Weiter} ok tun=${() => { setWert('heuteKarten', { o: [], ...wert('heuteKarten', {}), aus }); weiter(); }} />`;
}
const Weiter = ({ ok, tun, ohne, text }) => html`<div class="finfuss"><${Knopf} art="haupt-k" i="check" disabled=${!ok} onClick=${tun}>Fertig<//>${ohne && html`<${Knopf} art="still" onClick=${ohne}>${text}<//>`}</div>`;
const T = { heute: ['Heute', Heute], schule: ['Schule', Schule], musik: ['Musik', Musik], sport: ['Sport', Sport], schach: ['Schach', Schach] };
export default function Einstieg({ b }) { const [t, M] = T[b]; return html`<${Kopf} b=${b} titel=${t} /><div class="innen inhalt"><section class="karte einstieg"><${M} weiter=${() => { setWert('ein.' + b, 1); scrollTo(0, 0); }} /><p class="leise klein">Du kannst alles später ändern, unten auf jeder Seite mit „Seite anpassen“ oder in den Einstellungen.</p></section></div>`; }
