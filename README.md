# Silvester-Countdown

**CK by Christian Köhler**

Eine path-traced Taschenuhr mit durchbrochenem Sprungdeckel und Skelettwerk zählt die letzte Minute des Jahres herunter. Um 23:59 springt der Deckel auf, um Mitternacht gibt es Feuerwerk.

**Ablauf (nach der Ortszeit des Geräts)**

| Zeitraum | Anzeige |
|---|---|
| 1.–30. Dezember | Die Uhr läuft live. Antippen öffnet den Deckel, im Ring steht „noch X Tage bis Silvester“. |
| 31. Dezember | „heute ist Silvester“. Ab 23:58 wird es ruhig, um 23:59:00 springt der Deckel auf und der Countdown läuft. |
| 1. Januar, 00:00–00:30 | Blitz, Feuerwerk, „Frohes neues Jahr“. Ab 00:00:10 blendet die Signatur über ca. 3 s unter der Uhr ein. |
| bis 6. Januar | Nachklang: Deckel offen, Neujahrsgruß, gelegentlich eine Rakete. |
| restliches Jahr | ruhige Live-Taschenuhr |

**Feuerwerk:** Die eigene Feuerwerk-Engine (`fw/`, aus Physical-Mechanics-FX) zeigt um Mitternacht nacheinander ganze Programme: Grand Show, Golden, Classic, Japanese, Silver & Ice, Bombardement. Im Nachklang steigen einzelne Effekte wie Herz, Stern, Weide, Goldregen oder Kugelblitz. WebGL2 mit Canvas-2D-Ausweichlösung, die Qualität passt sich dem Gerät an.

**Schärfe:** Beim Hineinzoomen (oder still nach ein paar Sekunden) lädt die Seite Ebenen in doppelter Auflösung (`layers2x/`).

**Persönliche Fassung:** `/ac/` zeigt statt der Signatur den Gruß „wünschen Alkje & Christian“ (gleicher Ablauf, gleiche Parameter).

**Parameter:** `?demo` blendet Test-Knöpfe für alle Phasen ein. `?sig=always|newyear|off` steuert die Signatur.

**Rechte:** © Christian Köhler. Alle Rechte vorbehalten. Die Bilder, das 3D-Modell und das CK-Logo dürfen ohne Erlaubnis nicht weiterverwendet werden. Der Quellcode ist zur Ansicht veröffentlicht.

Die Quellen (3D-Modell, Render-Pipeline) liegen im privaten Repo Physical-Mechanics-FX.
