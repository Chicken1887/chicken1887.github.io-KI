/* Tabelle und Spielplan einer BTV-Gruppe aus der öffentlichen Druckversion (PDF) lesen */
import { workerRuf, workerStand } from './ki.js';
/* Nimmt eine Adresse von btv.de oder btv.liga.nu oder die Gruppennummer */
export const btvGruppe = (t) => (String(t).match(/group(?:id)?=(\d{3,10})/i) || String(t).trim().match(/^(\d{5,10})$/) || [])[1] || '';
export const btvSeite = (g) => `https://www.btv.de/de/spielbetrieb/tabelle-spielplan.html?groupid=${g}`;
/* Zeilen: [{ y, z: [{ x, r, t }] }], Zellen aus nah beieinander liegenden Textstücken */
export async function zeilen(b) {
  const p = await import('../lib/pdf.mjs'); p.GlobalWorkerOptions.workerSrc = new URL('../lib/pdf.worker.mjs', import.meta.url).href; const D = await p.getDocument({ data: b, isEvalSupported: false }).promise, o = [];
  for (let n = 1; n <= Math.min(D.numPages, 12); n++) {
    const I = (await (await D.getPage(n)).getTextContent()).items.filter((i) => i.str.trim()).map((i) => ({ x: i.transform[4], y: i.transform[5], r: i.transform[4] + i.width, t: i.str, h: i.height || 8 })).sort((a, c) => c.y - a.y || a.x - c.x), Z = [];
    for (const i of I) { const l = Z.at(-1); if (l && Math.abs(l.y - i.y) < 3) l.i.push(i); else Z.push({ y: i.y, s: n, i: [i] }); }
    for (const l of Z) { l.i.sort((a, c) => a.x - c.x); const z = []; for (const i of l.i) { const v = z.at(-1); if (v && i.x - v.r < i.h * 0.6) { v.t += (i.x - v.r > i.h * 0.12 && !v.t.endsWith(' ') ? ' ' : '') + i.t; v.r = i.r; } else z.push({ x: i.x, r: i.r, t: i.t }); } o.push({ y: l.y, s: n, z: z.map((c) => ({ ...c, t: c.t.replace(/\s+/g, ' ').trim() })) }); }
  }
  D.destroy(); return o;
}
const zahlen = /^\d+([:.,]\d+)?$/;
/* Umbrochene Namen stehen in eigenen Zeilen. Sie gehören zur nächstgelegenen Zeile mit Rang oder Termin */
export function btvLesen(Z) {
  const tabelle = [], spiele = [], kopf = []; let m = '', S = null, K = [], N = 0, anker = [], rest = [];
  const fertig = () => { for (const r of rest) { const a = anker.filter((x) => x.s === r.s).sort((p, q) => Math.abs(p.y - r.y) - Math.abs(q.y - r.y))[0]; if (a && Math.abs(a.y - r.y) < 30) for (const k in r.f) if (r.f[k]) a.f[k].push([r.y, r.f[k]]); } anker.forEach((a) => a.tun(Object.fromEntries(Object.entries(a.f).map(([k, l]) => [k, l.sort((p, q) => q[0] - p[0]).map((x) => x[1]).join(' ').replace(/- (?=[a-zäöü])/g, '-')])))); anker = []; rest = []; };
  for (const l of Z) {
    const T = l.z.map((c) => c.t), voll = T.join(' '); if (/^nu\.Dokument|\| Seite \d/.test(voll)) continue;
    if (/^Rang\b/.test(voll) && /Mannschaft/.test(voll)) { fertig(); m = 't'; K = voll.replace(/^.*?Mannschaft\s*/, '').split(' '); N = l.z.find((c) => /Mannschaft/.test(c.t)).x; if (/^Rang/.test(l.z.find((c) => /Mannschaft/.test(c.t)).t)) N += 20; continue; }
    if (/Heimmannschaft/.test(voll) && /Gastmannschaft/.test(voll)) { fertig(); m = 's'; const f = (r) => l.z.find((c) => r.test(c.t))?.x; S = { h: f(/^Heim/), g: f(/^Gast/), e: f(/^(Erg|Matches|MP)/) ?? 1e4 }; if (S.h === undefined || S.g === undefined) m = ''; continue; }
    if (!m) { kopf.push(voll); continue; }
    if (m === 't') {
      let i = l.z.length; while (i > 1 && zahlen.test(T[i - 1])) i--; const w = T.slice(i), r = T[0].match(/^(\d+)\.?(?:\s+(.+))?$/), wert = (q) => { const k = K.findIndex((x) => q.test(x)); return k < 0 ? '' : w[w.length - K.length + k] || ''; }, n = [r?.[2], ...T.slice(1, i)].filter(Boolean).join(' ');
      if (r && l.z[0].x < N - 4 && w.length > 1) anker.push({ y: l.y, s: l.s, f: { n: [[l.y, n]] }, tun: (f) => f.n.trim() && tabelle.push({ p: +r[1], n: f.n.trim(), id: f.n.trim(), sp: wert(/^Beg/), d: wert(/^Matches|^MP/), pk: wert(/^(Tab|P)unkte|^Pkt/) }) }); else if (l.z.length === 1 && l.z[0].x >= N - 4) rest.push({ y: l.y, s: l.s, f: { n: T[0] } });
      continue;
    }
    const sp = (a, b) => l.z.filter((c) => c.x >= a && c.x < b).map((c) => c.t).join(' '), links = sp(-1e4, S.h - 4), h = sp(S.h - 4, S.g - 4), g = sp(S.g - 4, S.e - 14), e = sp(S.e - 14, 1e5).match(/(\d+)\s*:\s*(\d+)/), d = links.match(/(\d\d)\.(\d\d)\.(\d{4}|\d\d)\b/), z = links.match(/\b(\d\d):(\d\d)\b/);
    if (d || z) anker.push({ y: l.y, s: l.s, f: { h: [[l.y, h]], g: [[l.y, g]] }, tun: (f) => { const t = d ? `${d[3].length < 4 ? '20' + d[3] : d[3]}-${d[2]}-${d[1]}` : spiele.at(-1)?.tag; if (t && f.h.trim() && f.g.trim()) spiele.push({ tag: t, zeit: z ? z[0] : '', heim: f.h.trim(), gast: f.g.trim(), erg: e ? [+e[1], +e[2]] : null }); } }); else if (h || g) rest.push({ y: l.y, s: l.s, f: { h, g } });
  }
  fertig(); const K2 = kopf.filter((x) => !/^(Tabelle|Spielplan)/.test(x)); return { saison: K2.length > 1 ? K2[0] : '', liga: K2.at(-1) || 'Tennis', tabelle, spiele };
}
export async function btvPdf(g) {
  const st = await workerStand(); if (!st.version) throw { code: 'einladung', msg: 'Dafür brauchst du ein Konto und den Einladungslink.' }; if (st.version < 6) throw { msg: 'Der Server bekommt dafür gerade ein Update. Versuch es später noch einmal.' };
  const r = await workerRuf('hole', { url: `https://btv.liga.nu/cgi-bin/WebObjects/nuLigaDokumentTENDE.woa/wa/nuDokument?dokument=ScheduleReportFOP&group=${g}`, als: 'pdf' }, { roh: true, ms: 40000 }), d = btvLesen(await zeilen(new Uint8Array(await r.arrayBuffer()))); if (!d.tabelle.length && !d.spiele.length) throw { msg: 'Zu dieser Gruppe gibt es beim BTV keinen lesbaren Spielplan.' }; return d;
}
export const mannschaften = (d) => [...new Set([...d.tabelle.map((x) => x.n), ...d.spiele.flatMap((x) => [x.heim, x.gast])])];
/* l: [{ g: Gruppe, n: Mannschaft }]. Ergebnis hat dieselbe Form wie beim Fußball */
export async function btv(l) {
  const R = await Promise.allSettled(l.map((x) => btvPdf(x.g))); if (R.every((r) => r.status === 'rejected')) throw R[0].reason;
  const teams = R.flatMap((r, i) => (r.status === 'fulfilled' ? [{ g: l[i].g, team: { id: l[i].n, name: l[i].n, art: r.value.saison, liga: r.value.liga }, tabelle: r.value.tabelle, spiele: r.value.spiele.filter((s) => s.heim === l[i].n || s.gast === l[i].n).map((s) => ({ ...s, id: `btv${l[i].g}-${s.tag}-${s.heim === l[i].n ? s.gast : s.heim}`.replace(/[^\w-]+/g, '_'), daheim: s.heim === l[i].n, art: r.value.liga, g: l[i].g })) }] : [])), spiele = teams.flatMap((t) => t.spiele).sort((a, b) => (a.tag + a.zeit < b.tag + b.zeit ? -1 : 1));
  const h = new Date().toISOString().slice(0, 10), n = spiele.find((s) => s.tag >= h) || spiele.at(-1), v = teams.find((t) => t.g === n?.g) || teams[0]; return { teams, team: v.team, tabelle: v.tabelle, spiele };
}
