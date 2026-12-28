/* Wissensgrundlage der KI für Schach und Gesundheit: geprüfte Studien mit Quelle. ki.js hängt sie an, wenn ein Aufruf „bereich“ setzt.
   Jede Aussage wurde am 26.12.2026 an der Kurzfassung geprüft. Neue Einträge nur mit Quelle, die man öffnen kann.
   s: Ergebnis, g: Grenze, q: Kurzbeleg, u: Adresse. Die KI verweist mit [Q1], belege() macht daraus Fußnoten */
const doi = (d) => 'https://doi.org/' + d;
const SCHLAF = { s: 'Für 13- bis 18-Jährige empfehlen Schlafmediziner regelmäßig 8 bis 10 Stunden Schlaf in 24 Stunden.', q: 'Paruthi et al. 2016', u: doi('10.5664/jcsm.5866') };
const UEBEN = (w, p) => ({ s: `Gezieltes Üben erklärt im Mittel etwa ${p} % der Leistungsunterschiede ${w}. Es ist nötig, reicht allein aber nicht.`, q: 'Hambrick et al. 2014', u: doi('10.1016/j.intell.2013.04.001') });
export const WISSEN = {
  schach: [UEBEN('im Schach', 34),
    { s: 'Übung ist notwendig, genügt aber nicht. Wer vor 13 ernsthaft anfing, erreichte in etwa 1 von 4 Fällen internationales Niveau, sonst in 1 von 55.', g: '104 Spieler aus Argentinien.', q: 'Gobet und Campitelli 2007', u: doi('10.1037/0012-1649.43.1.159') },
    { s: 'Langsames, genaues Rechnen ist für starke Spieler mindestens so wichtig wie für schwächere.', q: 'van Harreveld et al. 2007', u: doi('10.1007/s00426-006-0076-0') },
    { s: 'Schlechte Luft kostet Genauigkeit: 10 µg/m³ mehr Feinstaub im Raum erhöhten die Wahrscheinlichkeit für einen Fehler um 26,3 % (30.000 Züge).', q: 'Künn et al. 2023', u: doi('10.1287/mnsc.2022.4643') },
    { s: 'Schachunterricht verbesserte Mathe und Lesen mäßig (24 Studien, Effekt 0,34).', g: 'Keine der Studien war gut genug angelegt, um das Schach selbst als Ursache zu belegen.', q: 'Sala und Gobet 2016', u: doi('10.1016/j.edurev.2016.02.002') },
    { s: 'Sich selbst abfragen und Lernen über mehrere Tage verteilen wirkt am besten. Markieren und erneutes Lesen bringt wenig.', q: 'Dunlosky et al. 2013', u: doi('10.1177/1529100612453266') }, { s: 'Eigene Fähigkeiten schätzt man nur mäßig richtig ein (Zusammenhang 0,29), bei konkreten Fächern besser als allgemein.', q: 'Zell und Krizan 2014', u: doi('10.1177/1745691613518075') }],
  sport: [{ s: 'Kinder und Jugendliche sollen sich im Schnitt 60 Minuten am Tag mäßig bis intensiv bewegen, dazu regelmäßig die Muskeln kräftigen.', q: 'WHO, Bull et al. 2020', u: doi('10.1136/bjsports-2020-102955') }, SCHLAF,
    { s: 'Wenig Schlaf ging bei jugendlichen Sportlern mit mehr Verletzungen einher.', g: 'Umfrage unter 112 Jugendlichen, zeigt keine Ursache.', q: 'Milewski et al. 2014', u: doi('10.1097/BPO.0000000000000151') },
    { s: 'Das Aufwärmprogramm FIFA 11+ senkte Verletzungen im Fußball um etwa 39 % (4 Studien).', g: 'Freizeit- und unterer Leistungsbereich. Das ältere Programm „11“ half nicht.', q: 'Thorborg et al. 2017', u: doi('10.1136/bjsports-2016-097066') },
    { s: 'Programme mit der Nordic-Hamstring-Übung halbierten Verletzungen an der Oberschenkelrückseite ungefähr (15 Studien).', q: 'van Dyk et al. 2019', u: doi('10.1136/bjsports-2018-100045') },
    { s: 'Statisches Dehnen von 60 Sekunden und mehr je Muskel senkt die Leistung direkt danach um etwa 4,6 %, kürzeres nur um etwa 1,1 %. Dynamisches Dehnen direkt davor hilft leicht.', q: 'Behm et al. 2016', u: doi('10.1139/apnm-2015-0235') }, { s: 'Wer regelmäßiger schläft, hat bessere Noten (Zusammenhang 0,37).', g: 'Kleine Studie, die Ursache ist nicht geklärt.', q: 'Phillips et al. 2017', u: doi('10.1038/s41598-017-03171-4') }],
};

export const grundlage = (b) => (WISSEN[b] || []).map((x, i) => `[Q${i + 1}] ${x.s}${x.g ? ` Grenze: ${x.g}` : ''} (${x.q})`).join('\n');
/* [Q7] wird zur Fußnote [1] mit Quelle. Unbekannte Kennungen und erfundene DOI-Adressen fallen weg */
export function belege(t, b) {
  const L = WISSEN[b] || [], da = []; t = String(t).replace(/\s?[[(](Q\d{1,2}(?:\s*(?:,|;|und)\s*Q\d{1,2})*)[\])]/g, (m, k) => { const n = [...new Set(k.match(/\d+/g).map((x) => L[x - 1]).filter(Boolean).map((x) => { if (!da.includes(x)) da.push(x); return da.indexOf(x) + 1; }))].sort((p, q) => p - q); return n.length ? ' ' + n.map((x) => `[${x}]`).join('') : ''; });
  t = t.replace(/\s?\(?(?:https?:\/\/(?:dx\.)?doi\.org\/|\bdoi:\s*)10\.\d{4,9}\/[^\s\]]+/gi, (m) => (L.some((x) => m.includes(x.u.split('doi.org/')[1] || '§')) ? m : ''));
  return { text: t, quellen: da.map((x) => ({ t: x.q, url: x.u })) };
}
