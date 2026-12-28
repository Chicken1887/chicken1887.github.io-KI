/* Einladung, eigene Zugänge und Tagesmengen. Diese Seite teilt sich Firebase und den Worker mit einer anderen Seite.
   Von Firebase darf sie höchstens 40 % verbrauchen, bei bis zu 20 Konten mit je zwei Geräten. Die KI begrenzt der Worker selbst auf 50 %. */
const EK = 'twf.einladung', ZK = 'twf.zugang', GK = 'twf.garmin', GZ = 'twf.garminzugang', MK = 'twf.menge';
const lies = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, merk = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };
export const einladung = (neu) => { if (neu !== undefined) merk(EK, neu); return lies(EK); };
export const eingeladen = () => !!lies(EK);
/* Eigener WebUntis-Zugang: nur auf diesem Gerät, nie im Konto */
export const zugang = (neu) => { if (neu !== undefined) merk(ZK, neu); return lies(ZK); };
/* Eigener Schlüssel von Garmin, ebenso nur auf diesem Gerät. Der Worker macht daraus einen Zugang für etwa einen Tag, den sich das Gerät merkt */
export const garminKey = (neu) => { if (neu !== undefined) { merk(GK, neu); merk(GZ, ''); } return lies(GK); };
export const garminZugang = (neu) => { if (neu !== undefined) merk(GZ, neu && JSON.stringify({ t: neu, bis: Date.now() + 20 * 36e5 })); try { const x = JSON.parse(lies(GZ)); return x.bis > Date.now() ? x.t : ''; } catch { return ''; } };

/* Firebase gratis: 50.000 Lesevorgänge, 20.000 Schreibvorgänge am Tag, 1 GiB Speicher. 40 % davon, geteilt durch 20 Konten (und 2 Geräte) */
export const MENGE = { lesen: 500, schreiben: 200, speicher: 20e6 };
const pazifik = () => new Date().toLocaleDateString('sv', { timeZone: 'America/Los_Angeles' });      // dann stellt Firebase die Zähler zurück
export const menge = () => { let m; try { m = JSON.parse(lies(MK)); } catch {} return m?.tag === pazifik() ? m : { tag: pazifik(), lesen: 0, schreiben: 0 }; };
export const zaehle = (art, n = 1) => { const m = menge(); m[art] += n; merk(MK, JSON.stringify(m)); };
export const frei = (art) => menge()[art] < MENGE[art];
