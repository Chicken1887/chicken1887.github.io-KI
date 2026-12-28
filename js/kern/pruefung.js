/* Die Glocke: prüft viermal am Tag, ob Schlüssel noch gelten und alle Dienste antworten.
   War die Seite zu, holt sie die Prüfung beim Öffnen nach. */
import { useState, useEffect } from '../lib/preact.js';
import { wert, abgleich, geraetOk } from './store.js';
import { heute, plus, datum, abstand } from './zeit.js';
import { konto } from './konto.js';
import { untisWahl } from './plan.js';
import { eingeladen } from './gast.js';
import { btv } from './btv.js';
import { workerStand, workerRuf } from './ki.js';
import { wetter, abfahrten, bfv, kalenderAbo, nachrichten, garmin } from './quellen.js';

export const ZEITEN = ['02:00', '06:00', '10:00', '18:00'];
export const letzte = () => { const j = Date.now(); return Math.max(...[-1, 0].flatMap((t) => ZEITEN.map((z) => +datum(plus(heute(), t), z))).filter((x) => x <= j)); };
export const naechste = () => { const j = Date.now(); return Math.min(...[0, 1].flatMap((t) => ZEITEN.map((z) => +datum(plus(heute(), t), z))).filter((x) => x > j)); };
const lese = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }, merke = (k, x) => { try { localStorage.setItem(k, JSON.stringify(x)); } catch {} };
export const bericht = { ...lese('twf.pruefung', { zeit: 0, punkte: [] }), laeuft: false };
let gesehen = lese('twf.gesehen', []); const hoerer = new Set(), melden = () => hoerer.forEach((f) => f());
export const useBericht = () => { const [, s] = useState(0); useEffect(() => { const f = () => s((x) => x + 1); hoerer.add(f); return () => hoerer.delete(f); }, []); return bericht; };
export const probleme = () => bericht.punkte.filter((p) => p.art === 'fehler' || p.art === 'warn');
const marke = (p) => p.id + p.art + p.text;
export const neue = () => probleme().filter((p) => !gesehen.includes(marke(p))).length;
export const alsGesehen = () => { gesehen = probleme().map(marke); merke('twf.gesehen', gesehen); melden(); };

const VERB = ['einstellungen', 'verbindungen'], pause = (ms) => new Promise((r) => setTimeout(r, ms));
export async function pruefen() {
  if (bericht.laeuft || navigator.onLine === false) return; bericht.laeuft = true; melden();
  const P = [], neu = (id, name, art, text, ziel) => P.push({ id, name, art, text, ziel });
  /* Zweiter Versuch, damit ein kurzer Aussetzer nicht als Problem gilt */
  const dienst = async (id, name, f, ziel, wasTun) => { for (let i = 0; i < 2; i++) try { const t = await f(); return neu(id, name, Array.isArray(t) ? t[0] : 'gut', Array.isArray(t) ? t[1] : t || 'läuft', ziel); } catch (e) { if (i) return neu(id, name, 'warn', `${e?.msg || 'nicht erreichbar'}. ${wasTun || 'Das liegt meist am Anbieter und gibt sich von selbst.'}`, ziel); await pause(2500); } };
  const st = await workerStand(true), an = !!konto(), arbeit = [];
  if (!st.da) neu('worker', 'Server', 'warn', 'Der Server antwortet nicht oder wird gerade eingerichtet. Stundenplan und lange KI-Fragen fehlen so lange.', VERB);
  else if (!eingeladen()) neu('worker', 'Einladung', 'aus', 'Mit dem Einladungslink bekommst du Stundenplan und mehr KI.', VERB);
  else if (an) arbeit.push(workerRuf('gast', {}).then((r) => neu('worker', 'Einladung', r.anteil >= 100 ? 'warn' : 'gut', r.anteil >= 100 ? 'Das gemeinsame KI-Kontingent ist für heute aufgebraucht.' : `gültig, KI-Kontingent zu ${r.anteil} % benutzt`, VERB)).catch((e) => neu('worker', 'Einladung', e?.code === 'einladung' ? 'fehler' : 'warn', e?.msg || 'Der Server antwortet nicht.', VERB)));
  if (!an) neu('konto', 'Konto', 'aus', 'Du benutzt Tagwerk ohne Anmeldung.', ['einstellungen', 'daten']);
  else if (abgleich.zustand === 'login') neu('konto', 'Konto', 'fehler', 'Deine Anmeldung ist abgelaufen. Melde dich neu an.', ['einstellungen', 'daten']);
  else if (abgleich.zustand === 'fehler' || abgleich.zuGross) neu('konto', 'Konto und Sicherung', 'warn', abgleich.zuGross ? 'Ein Teil deiner Daten ist zu groß für die Sicherung.' : 'Der Abgleich klemmt gerade.', ['einstellungen', 'daten']);
  else if (abgleich.zustand === 'menge') neu('konto', 'Konto und Sicherung', 'warn', 'Die Tagesmenge fürs Abgleichen ist erreicht. Morgen geht es von selbst weiter, auf diesem Gerät ist alles gespeichert.', ['einstellungen', 'daten']);
  else neu('konto', 'Konto und Sicherung', 'gut', 'Alles gesichert', ['einstellungen', 'daten']);
  if (!geraetOk()) neu('speicher', 'Speicher auf diesem Gerät', 'fehler', 'Dieser Browser speichert gerade nichts dauerhaft.');
  const ort = wert('ort', null), F = wert('bus', {}).fenster || [], T = wert('bfv', ''), un = untisWahl(), K = wert('kalender', []).filter((k) => k.an !== false);
  if (ort) arbeit.push(dienst('wetter', 'Wetter', async () => { await wetter(ort); return `Daten für ${ort.name}`; }, ['heute', 'wetter']));
  if (F.some((f) => f.stop)) arbeit.push(dienst('bus', 'Busabfahrten', async () => { await abfahrten(F.find((f) => f.stop).stop); }, ['heute', 'bus']));
  if (T && wert('sportart', 'Sport') === 'Fußball') arbeit.push(dienst('bfv', 'Fußball beim BFV', async () => { const r = await bfv(T), l = r.spiele.at(-1); return l && l.tag < plus(heute(), -30) ? ['warn', 'Der Spielplan ist zu Ende. Trag die Adresse der neuen Saison ein.'] : `${r.spiele.length} Spiele`; }, ['sport', 'fussball'], 'Zur neuen Saison ändert sich die Adresse der Mannschaft.'));
  if (wert('btv', []).length && wert('sportart', 'Sport') === 'Tennis' && st.version >= 6 && an) arbeit.push(dienst('btv', 'Tennis beim BTV', async () => { const r = await btv(wert('btv', [])), l = r.spiele.at(-1); return l && l.tag < plus(heute(), -60) ? ['warn', 'Der Spielplan ist zu Ende. Verbinde die Gruppe der neuen Saison.'] : `${r.spiele.length} Spieltage`; }, ['sport', 'fussball']));
  if (/^(https|webcals?):/.test(un) && st.version && an) arbeit.push(dienst('ical', 'WebUntis-Kalender', async () => { await kalenderAbo(un); }, VERB, 'Prüfe die Adresse.'));
  if (st.version >= 2 && an) K.forEach((k) => arbeit.push(dienst('k' + k.id, `Kalender ${k.name}`, async () => { await kalenderAbo(k.url); }, VERB, 'Prüfe, ob der Link noch gilt.')));
  if (st.garmin) { arbeit.push(dienst('garmin', 'Garmin', async () => { await garmin('/usersummary-service/v2/dailysummaries', { startDate: heute(), endDate: heute() }); }, VERB, 'Prüfe unter Garmin, ob dein Schlüssel noch gilt.'));
    const bis = wert('garminBis', ''), n = bis ? abstand(bis) : 99; if (n < 22) neu('garminbis', 'Laufzeit deines Garmin-Schlüssels', n < 0 ? 'fehler' : 'warn', n < 0 ? 'Der Schlüssel ist abgelaufen. Erstelle bei Garmin einen neuen.' : `Der Schlüssel läuft in ${n} ${n === 1 ? 'Tag' : 'Tagen'} ab.`, VERB); }
  arbeit.push(dienst('news', 'Nachrichten', async () => { await nachrichten(); }, ['heute', 'news']));
  await Promise.allSettled(arbeit); const R = { fehler: 0, warn: 1, gut: 2, aus: 3 };
  Object.assign(bericht, { zeit: Date.now(), punkte: P.sort((a, b) => R[a.art] - R[b.art]), laeuft: false }); merke('twf.pruefung', { zeit: bericht.zeit, punkte: bericht.punkte }); melden();
}
export function pruefWache() {
  const los = () => { if (!document.hidden && bericht.zeit < letzte()) pruefen().catch(() => { bericht.laeuft = false; melden(); }); };
  setTimeout(los, 6000); setInterval(los, 60000); document.addEventListener('visibilitychange', () => setTimeout(los, 3000));
}
