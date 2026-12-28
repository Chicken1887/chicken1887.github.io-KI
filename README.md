# Tagwerk für Freunde

Startseite für Schüler mit fünf Bereichen: Heute, Schule, Musik, Sport und Schach. Beim ersten Öffnen schneidet man jeden Bereich auf sich zu. Läuft auf GitHub Pages, ohne Build-Schritt.

https://chicken1887.github.io/chicken1887.github.io-KI/

## Zusammenhang

- Die persönliche Seite liegt in `chicken1887.github.io`. Diese hier ist eine eigenständige Kopie ohne Social Media.
- Beide benutzen dasselbe Firebase-Projekt und denselben Cloudflare-Worker. Die Regeln für Firebase liegen im anderen Repository.
- Der neueste Code des Workers `edu-ki` liegt hier in `cloudflare/worker.js` (ab Version 11, enthält alles aus der Kopie im anderen Repository). Er geht nicht von selbst online, sondern wird bei Cloudflare eingefügt. Mit einem älteren Worker läuft die Seite weiter, nur Groq und Garmin fehlen.
- Getrennt sind Speicher im Browser (`twf…`), Dokumente in Firebase (`tf-…`) und Offline-Speicher (`twf-…`).

## Grenzen

- KI: höchstens 50 % der Gratis-Mengen. Der Worker zählt für alle Eingeladenen zusammen (Cloudflare 5.000 Neurons und 500 Antworten am Tag, Groq je Modell 50 Anfragen und 100.000 Tokens, 40 Antworten je Konto). Die Zahlen stehen oben im Worker unter `ANTEIL` und `GROQ`.
- Antworten kommen nur von Cloudflare, Groq und OVHcloud. Andere Anbieter sind für Eingeladene im Worker gesperrt und kommen auf der Seite nicht vor.
- Firebase: höchstens 40 %, das sind 500 Lese- und 200 Schreibvorgänge je Gerät und Tag, 20 MB je Konto, gerechnet für 20 Konten mit zwei Geräten (`js/kern/gast.js`).

## Schach, Gesundheit, Figuren

- Schach mit Puzzles (`js/bereiche/schach.js`, `puzzle.js`, `js/kern/schach.js`, `puzzle.js`) ist gleich wie auf der persönlichen Seite und lässt sich von dort kopieren.
- Gesundheit (`js/kern/gesund.js`, `js/bereiche/gesundheit.js`) rechnet auf dem Gerät. An die KI gehen Werte nur nach Zustimmung (`wert('kiGesundheit')`).
- Garmin: Jeder trägt unter Einstellungen, Verbindungen seinen eigenen Schlüssel ein. Er liegt nur auf dem Gerät (`twf.garmin`), der Worker benutzt ihn für diese eine Anfrage und speichert ihn nicht. Der Schlüssel der persönlichen Seite ist für Eingeladene gesperrt.
- Eule, Schneemann und Katze (`js/kern/tiere.js`, `figuren.js`) sind Zierde: klein, meist schlafend, ohne Zuhause, abschaltbar unter Einstellungen, Darstellung.

## Regeln

- Keine Schlüssel, Einladungscodes oder persönlichen Angaben in dieses Repository.
- Neue Datei angelegt? In `sw.js` eintragen und dort `V` erhöhen. Neue Puzzle-Aufgaben: dort `P` erhöhen.
