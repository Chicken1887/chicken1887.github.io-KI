/* Der gemeinsame KI-Assistent: Fragezeile, Gespräch und Recherche mit Quellen */
import { html, Icon, Knopf, Text, Segment, toast, dialog, kopieren, waehlen, bildKlein, pdfText, useState, useRef, useEffect, cx, Leer } from './kern/ui.js';
import { ki, kiJson, diktat, hoerZu, vorlesen, KI_WAHL, groqDa, worker } from './kern/ki.js';
import { gesundText, REGEL } from './kern/gesund.js';
import { liste, setze, hole, wert, setWert, loesche, uid } from './kern/store.js';
import { heute, lang, uhr } from './kern/zeit.js';
import { useKalender } from './kern/plan.js';
import { wikiSuche, wikiText, studien, pmc } from './kern/quellen.js';

/* ---------- Was die KI über den Bereich wissen darf ---------- */
export function kontext(b, kal) {
  const z = [`Heute ist ${lang(heute())} ${heute().slice(0, 4)}, ${uhr(new Date())} Uhr.`];
  if (b === 'schach') { const L = liste('partien').sort((a, c) => c.t - a.t).slice(0, 8); if (L.length) z.push('Letzte Schachpartien (mit Stockfish analysiert): ' + L.map((p) => `${p.er || 'eigene Eröffnung'}, ${p.ich === 'w' ? 'Weiß' : 'Schwarz'}, ${{ S: 'gewonnen', U: 'remis', N: 'verloren' }[p.erg]}, Genauigkeit ${p.acc[p.ich === 'w' ? 0 : 1]}`).join('; ')); }
  if (b === 'sport') z.push(wert('kiGesundheit', false) ? gesundText(kal) : 'Gesundheits- und Trainingsdaten sind für die KI nicht freigegeben. Freigeben kann der Nutzer sie unter Gesundheit, Verlauf.', 'Hauptsportart: ' + wert('sportart', 'Sport'), REGEL);
  return z.join('\n');
}
const REGELN = `Du bist der Assistent in Tagwerk, einer Seite für Schach und Gesundheit. Dein Gegenüber geht noch zur Schule. Antworte auf Deutsch, per Du, klar und knapp. Erfinde nichts: Wenn du etwas nicht sicher weißt, sag es. Schreibe Formeln als normalen Text mit Unicode (x², √, ∫), kein LaTeX. Bei Gesundheit: keine Diagnosen, bei Schmerzen oder Verletzungen Arzt oder Trainer empfehlen.`;

/* ---------- Artikel lesen, ohne die Seite zu verlassen ---------- */
export function Leser({ titel, s = 'de.wikipedia.org' }) {
  const [a, sa] = useState(null), [kurz, sk] = useState(null), [l, sl] = useState(false);
  useEffect(() => { wikiText(titel, s).then((p) => sa(p?.extract ? p : { fehlt: true })).catch(() => sa({ fehlt: true })); }, [titel]);
  if (!a) return html`<p class="leise">Lädt …</p>`; if (a.fehlt) return html`<p>Dieser Artikel konnte nicht geladen werden.</p>`;
  const md = a.extract.replace(/^\s*(={2,5})\s*(.*?)\s*\1\s*$/gm, '## $2').replace(/\n(?=[^\n])/g, '\n\n').split(/\n## (?:Weblinks|Einzelnachweise|Siehe auch|Literatur|Quellen|References|External links)\b/)[0];
  return html`<div class="leser stapel"><div class="reihe"><${Knopf} art="klein" i="sparkles" disabled=${l} onClick=${async () => { sl(true); try { sk(await ki(`Fasse diesen Artikel für einen Schüler in höchstens 8 Stichpunkten zusammen:\n\n${a.extract.slice(0, 14000)}`, { beiText: (t) => sk({ text: t }) })); } catch (e) { toast(e.msg, { art: 'warn' }); } sl(false); }}>Zusammenfassen<//><${Knopf} art="klein" i="volume-2" onClick=${() => vorlesen(a.extract.slice(0, 3000), s.startsWith('en') ? 'en-US' : 'de-DE')}>Vorlesen<//></div>
    ${kurz && html`<div class="kikasten"><${Text} t=${kurz.text} /></div>`}<${Text} t=${md} /><p class="leise klein">Text: Wikipedia-Autoren, CC BY-SA 4.0</p></div>`;
}
const Studie = ({ q }) => html`<div class="leser stapel"><h3>${q.t}</h3><p class="leise">${q.au.slice(0, 6).join(', ')}${q.au.length > 6 ? ' u. a.' : ''} (${q.jahr})${q.quelle ? `, ${q.quelle}` : ''}. ${q.typ ? `${q.typ}. ` : ''}Zitiert: ${q.zitiert}</p><p>${q.x}</p><h4>Quellenangabe (APA)</h4><p class="pre">${q.apa}</p><div class="reihe"><${Knopf} i="copy" onClick=${() => kopieren(q.apa)}>Quellenangabe kopieren<//>${/^https:/.test(q.frei || q.url || '') && html`<a class="knopf" href=${q.frei || q.url} target="_blank" rel="noopener"><${Icon} n="external-link" />${q.frei ? 'Volltext' : 'Zur Studie'}</a>`}</div></div>`;
export const zeigQuelle = (q) => dialog(q.art === 'studie' ? 'Studie' : q.t, q.art === 'studie' ? Studie : Leser, { class: 'breitf', p: q.art === 'studie' ? { q } : { titel: q.t, s: q.s } });

/* Recherche: KI wählt Suchbegriffe, die Seite holt Quellen, die KI antwortet nur daraus */
export async function recherche(frage, { schritt = () => {}, beiText, signal, b, eigen } = {}) {
  const G = b === 'sport';      // Gesundheit: zuerst Übersichtsarbeiten aus der Medizin, dazu die eigenen Werte, wenn sie freigegeben sind
  schritt('Überlegt sich Suchbegriffe');
  let p = { wiki: [frage], studien: G ? [frage] : [] };
  try { p = { ...p, ...(await kiJson(`Frage: ${frage}\n\nWelche Suchbegriffe führen zu guten Quellen? Form: {"wiki":["1 bis 3 kurze deutsche Wikipedia-Suchbegriffe"],"studien":["${G ? '2 englische Suchphrasen für medizinische Studien, 2 bis 4 Wörter' : '0 bis 2 englische Suchphrasen für wissenschaftliche Studien, leer wenn unnötig'}"]}`, { form: (j) => Array.isArray(j.wiki), signal, max: 900 })).json }; } catch (e) { if (e.code === 'abgebrochen') throw e; }
  schritt('Liest Quellen'); const Q = [];
  const w = await Promise.all((p.wiki || []).slice(0, 3).map((q) => wikiSuche(String(q), 3).catch(() => []))), da = new Set();
  for (const l of w) for (const a of l.slice(0, 2)) if (!da.has(a.t) && Q.length < 5) { da.add(a.t); Q.push({ art: 'wiki', ...a }); }
  await Promise.all(Q.map(async (q, i) => { const v = await wikiText(q.t, q.s, i < 2 ? 6500 : 2600).catch(() => null); q.voll = v?.extract || q.x; }));
  for (const l of await Promise.all((p.studien || []).slice(0, 2).map((q) => (G ? pmc(String(q).replace(/[():"]/g, ' '), 4, true).then((l) => (l.length ? l : Promise.reject())) : Promise.reject()).catch(() => studien(String(q), 3)).catch(() => [])))) for (const s of l) if (Q.length < 9 && !da.has(s.id)) { da.add(s.id); Q.push({ art: 'studie', ...s, voll: s.x.slice(0, 1800) }); }
  if (!Q.length) throw { msg: 'Dazu habe ich keine Quellen gefunden.' };
  schritt('Schreibt die Antwort');
  const a = await ki(`Beantworte die Frage nur mit den Quellen. Setze hinter jede Aussage die Nummer der Quelle in eckigen Klammern, zum Beispiel [2]. Wenn die Quellen etwas nicht hergeben, sag das.${eigen ? ' Beziehe die Antwort am Ende in 2 bis 3 Sätzen auf die eigenen Daten.' : ''}\n\nFrage: ${frage}\n\n${eigen ? `Eigene Daten des Nutzers:\n${eigen}\n\n` : ''}${Q.map((q, i) => `[${i + 1}] ${q.t}${q.jahr ? ` (${q.jahr})` : ''}\n${q.voll}`).join('\n\n')}`, { system: 'Du bist ein sorgfältiger Rechercheassistent für einen Schüler. Deutsch, gegliedert, ohne LaTeX.' + (G ? ' ' + REGEL : ''), stufe: 'stark', beiText, signal, privat: !!eigen });
  return { ...a, quellen: Q.map(({ voll, ...q }) => q) };
}
export const Quellen = ({ l }) => html`<div class="vorschlaege">${l.map((q, i) => (!q.art ? /^https:/.test(q.url) && html`<a class="chip" key=${i} href=${q.url} target="_blank" rel="noopener"><b>${i + 1}</b>${String(q.t).slice(0, 44)}<${Icon} n="external-link" g=${13} /></a>` : html`<button type="button" class="chip" key=${i} onClick=${() => zeigQuelle(q)}><b>${i + 1}</b>${q.t.slice(0, 44)}${q.t.length > 44 ? '…' : ''}</button>`))}</div>`;

/* ---------- KI-Hilfe an einer Stelle im Bereich. Im Schach kommen die geprüften Grundlagen dazu ---------- */
const hier = () => (location.hash.split('/')[1] === 'schach' ? { bereich: 'schach' } : {});
export const KiVon = ({ a, text }) => html`${a.quellen?.length > 0 && html`<${Quellen} l=${a.quellen} />`}<div class="wer reihe leise klein"><span>${a.anbieter ? `${a.anbieter}, ${a.modell}` : ''}</span>${text && html`<button type="button" onClick=${() => kopieren(text)} aria-label="Antwort kopieren"><${Icon} n="copy" g=${16} /></button><button type="button" onClick=${() => vorlesen(text)} aria-label="Vorlesen"><${Icon} n="volume-2" g=${16} /></button>`}</div>`;
export function KiHilfe({ knopf, frage, o = {}, nach, i = 'sparkles', art = 'klein', pruefe }) {
  const [a, s] = useState(null), [l, sl] = useState(false), c = useRef();
  useEffect(() => () => c.current?.abort(), []);
  const los = async () => { const w = pruefe?.(); if (w) return toast(w, { art: 'warn' }); c.current?.abort(); c.current = new AbortController(); sl(true); s({ text: '' }); try { s(await ki(await frage(), { ...(o.warm > 0.5 ? {} : hier()), ...o, frisch: !!a, signal: c.current.signal, beiText: (t) => s({ text: t }) })); } catch (e) { s(null); if (e.code !== 'abgebrochen') toast(e.msg || 'Das hat nicht geklappt.', { art: 'warn' }); } sl(false); };
  const v = a;
  return html`<div class="stapel"><div class="reihe"><${Knopf} i=${i} art=${art} disabled=${l} onClick=${los}>${l ? 'Denkt nach …' : a ? 'Noch einmal' : knopf}<//>${l && html`<${Knopf} art="klein still" i="x" onClick=${() => c.current?.abort()}>Stopp<//>`}</div>${a?.text && html`<div class="kikasten"><${Text} t=${v.text} /><${KiVon} a=${a} text=${v.text} />${!l && nach?.(a.text)}</div>`}</div>`;
}

/* ---------- Gespräch ---------- */
const START = {
  schach: ['Woran verliere ich meistens?', 'Welche Eröffnung passt zu mir?', 'Erklär mir die Idee der Italienischen Partie'],
  sport: ['Warum schwankt meine HRV?', 'Wie erhole ich mich nach dem Sport am besten?', 'Was hilft nachweislich beim Einschlafen?'],
};
/* Die Fragezeile unter dem Kopf */
export function Frag({ b }) {
  const [t, s] = useState(''), platz = b === 'schach' ? 'Frag zu deinen Partien' : 'Frag zu deinen Werten oder nach Studien', los = (text) => globalThis.tagwerk.assistent(b, { text, los: true });
  return html`<div class="innen fragz"><form class="frag" onSubmit=${(e) => { e.preventDefault(); if (!t.trim()) return; los(t.trim()); s(''); }}><${Icon} n="sparkles" g=${20} /><input aria-label=${platz} placeholder=${platz} enterkeyhint="send" value=${t} onInput=${(e) => s(e.target.value)} />${t.trim() && html`<button class="knopf nur haupt-k" aria-label="Fragen"><${Icon} n="send" g=${18} /></button>`}</form><div class="ideen">${START[b].map((x) => html`<button type="button" class="chip" key=${x} onClick=${() => los(x)}>${x}</button>`)}</div></div>`;
}
/* Welche KI antwortet zuerst? Dieselbe Einstellung wie unter Einstellungen, Allgemein */
const Wer = () => { const w = wert('kiVorzug', 'auto'); return html`<div class="reihe wera"><label class="chip"><${Icon} n="sparkles" g=${15} />KI<select aria-label="Welche KI zuerst?" onChange=${(e) => { setWert('kiVorzug', e.target.value); if (e.target.value === 'groq' && worker.stand?.version && !groqDa()) toast('Groq ist auf dem Server noch nicht freigeschaltet. Bis dahin antwortet Cloudflare.', { ms: 6000 }); }}>${KI_WAHL.map(([k, n]) => html`<option value=${k} selected=${w === k}>${n.split(':')[0]}</option>`)}</select></label></div>`; };
export function Assistent({ b: b0 = 'schach', text = '', modus: m0 = 'chat', los: sofort }) {
  const b = START[b0] ? b0 : 'schach', kal = useKalender(), [c, sc] = useState({ id: uid(), m: [] }), [e, se] = useState(text), [l, sl] = useState(''), [modus, sm] = useState(m0), [an, san] = useState([]), [rec, sr] = useState(null), [alte, salt] = useState(false), ctl = useRef(), ende = useRef();
  useEffect(() => { ende.current?.scrollIntoView({ block: 'end' }); }, [c.m.length, l]);
  useEffect(() => { if (sofort && text) los(text); return () => ctl.current?.abort(); }, []);
  const merk = (x) => { sc(x); setze('chat', { id: x.id, b, titel: x.m[0]?.t.slice(0, 60), m: x.m.slice(-30) }); const a = liste('chat').sort((p, q) => q.u - p.u); a.slice(25).forEach((y) => loesche('chat', y.id)); };
  const los = async (t = e.trim()) => {
    if ((!t && !an.length) || l) return; const bild = an.filter((x) => x.url).map((x) => x.url), dt = an.filter((x) => x.text).map((x) => `Datei „${x.n}“:\n${x.text.slice(0, 40000)}`).join('\n\n');
    const n = { ...c, m: [...c.m, { r: 'user', t: t || 'Sieh dir das an.', d: an.map((x) => x.n), dt: dt.slice(0, 12000) }] }; sc(n); se(''); san([]); ctl.current = new AbortController(); const sig = ctl.current.signal, live = (x) => sc({ ...n, m: [...n.m, { r: 'ki', t: x, live: 1 }] });
    try {
      let a; const G = b === 'sport', frei = G && wert('kiGesundheit', false), W = G ? { bereich: 'sport' } : b === 'schach' ? { bereich: 'schach' } : {};      // Gesundheitswerte gehen nur an Cloudflare und Groq
      if (modus === 'recherche') a = await recherche(t, { schritt: sl, beiText: live, signal: sig, b, eigen: frei ? gesundText(kal) : '' });
      else { sl('Denkt nach'); const v = n.m.slice(-12).map((x, i, z) => ({ role: x.r === 'user' ? 'user' : 'assistant', content: (x.dt && i > z.length - 5 ? x.dt + '\n\n' : '') + (i === z.length - 1 && dt ? dt + '\n\n' : '') + x.t })); a = await ki(v, { ...W, privat: frei, system: REGELN + '\n\nStand:\n' + kontext(b, kal), stufe: 'stark', bilder: bild, beiText: live, signal: sig, frisch: true, kurz: `Antworte einem Schüler auf Deutsch, klar und knapp, Formeln in Unicode. ${t}` }); }
      merk({ ...n, m: [...n.m, { r: 'ki', t: a.text, wer: `${a.anbieter}, ${a.modell}`, q: a.quellen }] });
    } catch (x) { sc(c); se(t); if (x.code !== 'abgebrochen') toast(x.msg || 'Das hat nicht geklappt.', { art: 'warn' }); }
    sl('');
  };
  const dazu = async (fl) => { for (const f of fl) { try { if (f.type.startsWith('image/')) { const url = await bildKlein(f); san((x) => [...x, { n: f.name, url }]); } else if (/pdf$/i.test(f.type + f.name)) { const p = await pdfText(f); san((x) => [...x, { n: f.name, text: p.text }, ...p.bilder.map((url, i) => ({ n: `${f.name} S. ${i + 1}`, url }))]); } else { const t2 = await f.text(); san((x) => [...x, { n: f.name, text: t2 }]); } } catch { toast(`„${f.name}“ konnte nicht gelesen werden.`, { art: 'warn' }); } } };
  const aufnehmen = async () => { try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }), r = new MediaRecorder(st), d = []; r.ondataavailable = (x) => d.push(x.data); r.onstop = async () => { st.getTracks().forEach((x) => x.stop()); sr(null); sl('Versteht dich'); try { const t = await diktat(new Blob(d, { type: r.mimeType })); se((x) => (x ? x + ' ' : '') + t); } catch (x) { toast(x.msg, { art: 'warn', ms: 6000 }); } sl(''); }; r.start(); sr(() => () => r.stop()); setTimeout(() => r.state === 'recording' && r.stop(), 90000); } catch { toast('Das Mikrofon ist nicht freigegeben.', { art: 'warn' }); } };
  const sprich = () => {
    if (rec) return rec(); const vor = e ? e + ' ' : '';
    const st = hoerZu((t) => se(vor + t), (f) => { sr(null); if (['service-not-allowed', 'language-not-supported', 'network'].includes(f)) aufnehmen(); else if (f === 'not-allowed') toast('Das Mikrofon ist nicht freigegeben.', { art: 'warn' }); });
    if (st) sr(() => st); else aufnehmen();
  };
  if (alte) return html`<div class="stapel"><${Knopf} i="arrow-left" art="klein" onClick=${() => salt(false)}>Zurück<//><div class="liste">${liste('chat').sort((p, q) => q.u - p.u).map((x) => html`<div class="zeile" key=${x.id}><button type="button" style="flex:1" onClick=${() => { sc(x); salt(false); }}><b>${x.titel}</b><small>${new Date(x.u).toLocaleDateString('de-DE')}, ${x.m.length} Nachrichten</small></button><${Knopf} art="nur klein still" i="trash-2" aria-label="Löschen" onClick=${() => loesche('chat', x.id)} /></div>`)}</div>${!liste('chat').length && html`<${Leer} i="message-circle">Hier erscheinen deine Gespräche.<//>`}</div>`;
  return html`<${Wer} /><div class="reihe zw"><${Segment} name="Art" wert=${modus} tun=${sm} optionen=${[['chat', 'Gespräch', 'message-circle'], ['recherche', 'Recherche', 'globe']]} /><div class="reihe"><${Knopf} art="klein still" i="history" aria-label="Frühere Gespräche" onClick=${() => salt(true)}>Früher<//>${c.m.length > 0 && html`<${Knopf} art="klein still" i="plus" onClick=${() => { ctl.current?.abort(); sc({ id: uid(), m: [] }); }}>Neu<//>`}</div></div>
    <div class="gespraech" aria-live="polite">${!c.m.length && html`<p class="leise">${modus === 'recherche' ? 'Ich suche in Studien und Wikipedia und antworte mit Quellen.' : (b === 'schach' ? 'Ich kenne deine letzten Partien.' : 'Deine Werte kenne ich nur, wenn du sie unter Verlauf freigibst.')}</p><div class="vorschlaege">${(modus === 'recherche' ? (b === 'schach' ? ['Wie wird man nachweislich besser im Schach?', 'Woher kommt die Sizilianische Verteidigung?'] : ['Wie schläft man nachweislich besser?', 'Was bringt Kaltbaden nach dem Sport?']) : START[b]).map((t) => html`<button type="button" class="chip" onClick=${() => los(t)}>${t}</button>`)}</div>`}
      ${c.m.map((m, i) => { if (m.r === 'user') return html`<div class="ich" key=${i}><span class="pre">${m.t}</span>${m.d?.length > 0 && html`<div class="klein leise">${m.d.join(', ')}</div>`}</div>`; const v = { text: m.t }; return html`<div class="sie" key=${i}><${Text} t=${v.text} />${m.q && html`<${Quellen} l=${m.q} />`}${!m.live && html`<div class="wer"><span>${m.wer}</span><button type="button" onClick=${() => kopieren(v.text)}><${Icon} n="copy" g=${15} />Kopieren</button><button type="button" onClick=${() => vorlesen(v.text)}><${Icon} n="volume-2" g=${15} />Vorlesen</button></div>`}</div>`; })}
      ${l && html`<p class="leise tipptipp">${l} <span>·</span><span>·</span><span>·</span></p>`}<div ref=${ende}></div></div>
    <div><div class="vorschlaege">${an.map((x, i) => html`<button type="button" class="chip" onClick=${() => san(an.filter((_, k) => k !== i))}>${x.n}<${Icon} n="x" g=${14} /></button>`)}</div>
    <form class="eingabe" onSubmit=${(x) => { x.preventDefault(); los(); }}><${Knopf} i="paperclip" aria-label="Foto, PDF oder Text anhängen" onClick=${async () => dazu(await waehlen('image/*,application/pdf,.txt,.md,.csv', true))} /><textarea aria-label="Nachricht" placeholder=${modus === 'recherche' ? 'Dein Thema' : 'Deine Frage'} value=${e} onInput=${(x) => { se(x.target.value); x.target.style.height = '48px'; x.target.style.height = Math.min(180, x.target.scrollHeight) + 'px'; }} onKeyDown=${(x) => { if (x.key === 'Enter' && !x.shiftKey && matchMedia('(pointer:fine)').matches) { x.preventDefault(); los(); } }}></textarea><${Knopf} i=${rec ? 'square' : 'mic'} art=${rec ? 'rot' : ''} aria-label=${rec ? 'Aufnahme beenden' : 'Sprechen'} onClick=${sprich} />${l ? html`<${Knopf} i="square" art="rot" aria-label="Stopp" onClick=${() => ctl.current?.abort()} />` : html`<button class="knopf nur haupt-k" aria-label="Senden"><${Icon} n="send" g=${20} /></button>`}</form></div>`;
}
