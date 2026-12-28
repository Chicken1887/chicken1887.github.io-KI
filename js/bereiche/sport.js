/* Bereich Gesundheit: Übersicht mit Tagesauswertung und Verlauf. Die Karten stehen in gesundheit.js, gerechnet wird in js/kern/gesund.js */
import { html, toast, pl } from '../kern/ui.js';
import { Raster } from '../kern/anpassen.js';
import { useKalender } from '../kern/plan.js';
import { useGarmin, useBericht, schlafplan } from '../kern/gesund.js';
import { Kopf } from '../app.js';
import { Koerperbild, TagesKarte, WerteKarte, MusterKarte, SchlafKarte, GarminKarte, Verlauf } from './gesundheit.js';
/* Erst die Auswertung, dann Werte, Zusammenhänge und der Abend */
function Uebersicht({ kal, g }) {
  const t = useBericht(kal, g);
  return html`${!g.da && html`<${GarminKarte} g=${g} />`}<${TagesKarte} kal=${kal} t=${t} /><${Raster} b="sport" class="drei"><${WerteKarte} titel="Deine Werte" /><${MusterKarte} titel="Was bei dir zusammenhängt" kal=${kal} />${schlafplan(kal) && html`<${SchlafKarte} titel="Heute Abend" kal=${kal} />`}<//>`;
}
export default function Gesundheit({ u }) {
  const kal = useKalender(), g = useGarmin((n) => toast(`${pl(n, 'neue Aktivität', 'neue Aktivitäten')} von Garmin`)), v = ['koerper', 'verlauf'].includes(u) ? 'koerper' : '';
  return html`<${Kopf} b="sport" titel="Gesundheit" u=${v} bild=${!v && html`<${Koerperbild} kal=${kal} />`} reiter=${[['', 'Übersicht'], ['koerper', 'Verlauf']]} /><div class="innen inhalt">${v ? html`<${Verlauf} kal=${kal} g=${g} />` : html`<${Uebersicht} kal=${kal} g=${g} />`}</div>`;
}
