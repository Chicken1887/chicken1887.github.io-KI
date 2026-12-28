/* Live-Daten aus dem Internet. Jede Quelle wird zwischengespeichert, regelmäßig und beim Zurückkehren zur Seite erneuert. */
import { useState, useEffect, useRef } from '../lib/preact.js';
import { cacheHole, cacheSetze } from './store.js';
import { zugang, garminKey, garminZugang } from './gast.js';
import { workerStand, workerRuf, worker } from './ki.js';
import { iso, uhr, datum, plus, heute, montag } from './zeit.js';

export const quellen = new Map();            // für die Übersicht in den Einstellungen: name -> { ok, zeit, fehler, titel }
const mem = new Map(), wartet = new Map();
/* Für den Knopf „Alles neu laden“ (neuladen.js): jede Quelle, die seit dem Öffnen gebraucht wurde, und die gerade sichtbaren. Was vor „ab“ geladen wurde, gilt danach als alt */
const gesehen = new Map(), offen = new Map(); let ab = 0;
async function holen(key, f) { return wartet.get(key) || (() => { const p = f().finally(() => wartet.delete(key)); wartet.set(key, p); return p; })(); }

/* key: eindeutiger Name (null = aus), alle: Abstand in Sekunden */
export function useQuelle(key, f, { alle = 900, titel } = {}) {
  const [, s] = useState(0), r = useRef({}), mal = () => s((x) => x + 1);
  if (r.current.key !== key) r.current = { key, laedt: !!key, ...(mem.get(key) || {}) };
  useEffect(() => {
    if (!key) return; const e = r.current; let da = true;
    const hol = async (zwang) => {
      if (!zwang && e.zeit && Date.now() - e.zeit < alle * 1000 && (e.zeit >= ab || alle > 172800)) return;
      e.laedt = true; mal();
      try { const d = await holen(key, f); Object.assign(e, { d, zeit: Date.now(), fehler: '' }); mem.set(key, { d, zeit: e.zeit }); cacheSetze(key, { d, zeit: e.zeit }); if (titel) quellen.set(titel, { ok: true, zeit: e.zeit }); } catch (x) { e.fehler = x?.msg || 'nicht erreichbar'; e.code = x?.code; if (titel) quellen.set(titel, { ok: false, zeit: Date.now(), fehler: e.fehler }); }
      e.laedt = false; if (da) mal();
    };
    e.neu = () => hol(true); gesehen.set(key, { f, titel, alle }); const M = offen.get(key) || new Set(); offen.set(key, M); M.add(e.neu);
    (async () => { if (!e.zeit) { const c = await cacheHole(key); if (c && !e.zeit) { Object.assign(e, c); if (da) mal(); } } hol(); })();
    const t = setInterval(() => { if (!document.hidden) hol(); }, Math.min(alle, 60) * 1000), v = () => { if (!document.hidden) hol(); };
    document.addEventListener('visibilitychange', v); addEventListener('online', v);
    return () => { da = false; M.delete(e.neu); clearInterval(t); document.removeEventListener('visibilitychange', v); removeEventListener('online', v); };
  }, [key, alle]);
  return r.current;
}
export const allesAlt = () => { ab = Date.now(); };
/* Lädt alles Gesehene neu. Haltestellen einer Linie und Ortsnamen ändern sich kaum und bleiben. Ergebnis: [{ key, titel, ok, fehler }] */
export const quellenNeu = () => Promise.all([...gesehen].filter(([, q]) => q.alle <= 172800).map(async ([key, { f, titel }]) => {
  offen.get(key)?.forEach((n) => n()); let r; try { const d = await holen(key, f), zeit = Date.now(); mem.set(key, { d, zeit }); cacheSetze(key, { d, zeit }); r = { ok: true, zeit }; } catch (x) { r = { ok: false, zeit: Date.now(), fehler: x?.msg || 'nicht erreichbar' }; }
  if (titel) quellen.set(titel, r); return { key, titel, ...r };
}));
export async function json(url, o = {}) {
  let r; try { r = await fetch(url, { signal: AbortSignal.timeout(o.ms || 15000), ...(Date.now() - ab < 30000 && { cache: 'no-cache' }) }); } catch { throw { code: 'offline', msg: navigator.onLine === false ? 'offline' : 'nicht erreichbar' }; }
  if (!r.ok) throw { status: r.status, msg: 'nicht erreichbar' }; return r.json();
}

export async function ferien(land = 'DE-BY') { const v = plus(heute(), -30), b = plus(heute(), 420), u = (x) => json(`https://openholidaysapi.org/${x}?countryIsoCode=DE&subdivisionCode=${land}&languageIsoCode=DE&validFrom=${v}&validTo=${b}`), [s, f] = await Promise.all([u('SchoolHolidays'), u('PublicHolidays')]); const m = (l) => l.map((x) => ({ t: x.name[0].text, von: x.startDate, bis: x.endDate })); return { ferien: m(s), feiertage: m(f) }; }

/* ---------- Nachschlagen: Wikipedia, OpenAlex, Europe PMC ---------- */
const WIKI = (s) => `https://${s}/w/api.php?format=json&formatversion=2&origin=*&`;
export const wikiSuche = async (q, n = 8, s = 'de.wikipedia.org') => ((await json(WIKI(s) + `action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=${n}&prop=extracts|pageimages|description&exintro=1&explaintext=1&exlimit=${n}&exchars=400&piprop=thumbnail&pithumbsize=240`)).query?.pages || []).sort((a, b) => a.index - b.index).map((p) => ({ t: p.title, x: p.extract || p.description || '', bild: p.thumbnail?.source, s }));
export const wikiText = async (titel, s = 'de.wikipedia.org', zeichen) => (await json(WIKI(s) + `action=query&prop=extracts|info&inprop=url&redirects=1&explaintext=1&exsectionformat=wiki${zeichen ? `&exchars=${zeichen}` : ''}&titles=${encodeURIComponent(titel)}`)).query?.pages?.[0];
export async function studien(q, n = 8) {
  return (await json(`https://api.openalex.org/works?search=${encodeURIComponent(q)}&per-page=${n}&filter=has_abstract:true`)).results.map((w) => {
    const a = []; for (const [k, l] of Object.entries(w.abstract_inverted_index || {})) for (const i of l) a[i] = k;
    const au = (w.authorships || []).map((x) => x.author.display_name), nach = au.map((x) => { const p = x.split(' '); return `${p.at(-1)}, ${p.slice(0, -1).map((y) => y[0] + '.').join(' ')}`; }), q2 = w.primary_location?.source?.display_name, b = w.biblio || {};
    return { id: w.id, t: w.title, jahr: w.publication_year, au, quelle: q2, x: a.join(' '), zitiert: w.cited_by_count, doi: w.doi, frei: w.open_access?.oa_url, apa: `${nach.length > 20 ? nach.slice(0, 19).join(', ') + ', … ' + nach.at(-1) : nach.length > 1 ? nach.slice(0, -1).join(', ') + ' & ' + nach.at(-1) : nach[0] || 'o. V.'} (${w.publication_year}). ${w.title}.${q2 ? ` ${q2}` : ''}${b.volume ? `, ${b.volume}` : ''}${b.issue ? `(${b.issue})` : ''}${b.first_page ? `, ${b.first_page}${b.last_page && b.last_page !== b.first_page ? '–' + b.last_page : ''}` : ''}. ${w.doi || ''}`.trim() };
  });
}
/* Medizinische Studien aus Europe PMC, ohne Schlüssel. Gibt dieselbe Form zurück wie studien(). uebersicht: nur Arbeiten, die viele Studien zusammenfassen */
const ohneTags = (t) => new DOMParser().parseFromString(String(t || '').replace(/<\/?(h4|p|br)[^>]*>/gi, ' '), 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
export async function pmc(q, n = 8, uebersicht) {
  const f = `(${q}) AND HAS_ABSTRACT:Y AND LANG:eng${uebersicht ? ' AND (PUB_TYPE:"systematic review" OR PUB_TYPE:"meta-analysis" OR PUB_TYPE:"review")' : ''}`, l = (await json(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&resultType=core&pageSize=${n}&query=${encodeURIComponent(f)}`)).resultList?.result || [];
  return l.filter((w) => w.abstractText && w.title).map((w) => {
    const T = ohneTags(w.title).replace(/\.$/, ''), au = (w.authorList?.author || []).map((a) => a.fullName || a.collectiveName).filter(Boolean), nach = (w.authorList?.author || []).map((a) => (a.lastName ? `${a.lastName}, ${(a.initials || '').split('').map((x) => x + '.').join(' ')}` : a.collectiveName)).filter(Boolean), j = w.journalInfo || {}, z = j.journal?.title?.split(' : ')[0], art = (w.pubTypeList?.pubType || []).join(' ').toLowerCase();
    return { id: `${w.source}${w.id}`, t: T, jahr: +w.pubYear || '', au, quelle: z, x: ohneTags(w.abstractText), zitiert: w.citedByCount || 0, doi: w.doi && `https://doi.org/${w.doi}`, url: `https://europepmc.org/article/${w.source}/${w.id}`, frei: w.isOpenAccess === 'Y' && w.pmcid ? `https://europepmc.org/articles/${w.pmcid}` : '', typ: /meta-analysis/.test(art) ? 'Metaanalyse' : /systematic review/.test(art) ? 'Systematische Übersicht' : /review/.test(art) ? 'Übersicht' : /randomi/.test(art) ? 'Zufallsversuch' : 'Einzelstudie', apa: `${nach.length > 20 ? nach.slice(0, 19).join(', ') + ', … ' + nach.at(-1) : nach.length > 1 ? nach.slice(0, -1).join(', ') + ' & ' + nach.at(-1) : nach[0] || 'o. V.'} (${w.pubYear}). ${T}.${z ? ` ${z}` : ''}${j.volume ? `, ${j.volume}` : ''}${j.issue ? `(${j.issue})` : ''}${w.pageInfo ? `, ${w.pageInfo}` : ''}.${w.doi ? ` https://doi.org/${w.doi}` : ''}` };
  });
}
/* ---------- Garmin (persönlicher API-Schlüssel, liegt nur im Worker) ---------- */
/* Garmin mit dem eigenen Schlüssel. Er wird nur mitgeschickt, wenn es ihn gibt, den Zugang daraus merkt sich dieses Gerät */
export async function garmin(pfad, p) {
  const schluessel = garminKey(); if (!schluessel) throw { code: 'einrichten', msg: 'Trag zuerst deinen Garmin-Schlüssel ein.' };
  return workerRuf('garmin', { pfad, p, schluessel, zugang: garminZugang() }, { beiKopf: (h) => h.get('X-Garmin') && garminZugang(h.get('X-Garmin')) });
}
