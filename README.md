# Tagwerk für Freunde

Startseite für Schüler mit vier Bereichen: Heute, Schule, Musik und Sport. Beim ersten Öffnen schneidet man jeden Bereich auf sich zu. Läuft auf GitHub Pages, ohne Build-Schritt.

https://chicken1887.github.io/chicken1887.github.io-KI/

## Zusammenhang

- Die persönliche Seite liegt in `chicken1887.github.io`. Diese hier ist eine eigenständige Kopie ohne Social Media.
- Beide benutzen dasselbe Firebase-Projekt und denselben Cloudflare-Worker. Der Code des Workers und die Regeln für Firebase liegen nur im anderen Repository.
- Getrennt sind Speicher im Browser (`twf…`), Dokumente in Firebase (`tf-…`) und Offline-Speicher (`twf-…`).

## Grenzen

Diese Seite soll höchstens 40 % der Gratis-Kontingente verbrauchen.

- KI: zählt der Worker für alle Eingeladenen zusammen (4.000 Neurons und 400 Antworten am Tag, 40 je Konto).
- Firebase: 500 Lese- und 200 Schreibvorgänge je Gerät und Tag, 20 MB je Konto, gerechnet für 20 Konten mit zwei Geräten (`js/kern/gast.js`).

## Regeln

- Keine Schlüssel, Einladungscodes oder persönlichen Angaben in dieses Repository.
- Neue Datei angelegt? In `sw.js` eintragen und dort `V` erhöhen.
