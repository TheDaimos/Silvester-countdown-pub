# Scharfes Zoomen · 30. Dezember 2026

Christian Köhler, ursprünglicher Schöpfer.

Befund Christian: Beim Heranzoomen im Weather-Station-Premium-Fenster verliert die Uhr erheblich an Details.

Ursache: `#stage` hatte dauerhaft `will-change:transform`. Browser behalten eine so markierte Ebene in der Auflösung, in der sie zuerst gezeichnet wurde. Ein 3- bis 5-facher Zoom vergrößert dann nur dieses Bild, statt die hoch aufgelösten Ebenen (`layers2x`, 3200 px breit) neu zu zeichnen. Bei den Zeigern und der Unruh gilt dasselbe.

Änderung (`watch-zoom.js`, beide Seiten): Die Ebene ist nur noch hervorgehoben, solange sich die Ansicht bewegt (Klasse `moving`). Etwa 0,2 s nach Ende von Pinch, Mausrad oder Doppelklick fällt sie weg, und der Browser zeichnet in der neuen Vergrößerung scharf neu. Bei vergrößerter, ruhender Ansicht sind auch Zeiger und Unruh nicht mehr hervorgehoben. Die Bilder sind unverändert.

`node --test tests/watch-zoom.test.mjs`: 4 Tests bestanden, einer davon neu. Echte Geräte (iPad, Android, Companion-App) prüft Christian.

## Nachtrag 30.12.2026 (2): Schärfe unabhängig vom Browser

Der erste Fix (`will-change` nur während der Bewegung) verlässt sich darauf, dass der Browser eine skalierte Ebene nach dem Zoomen neu rastert. Das entscheidet der Browser selbst; Safari auf iPhone/iPad behält feste, eigenständige Ebenen gern im alten Raster.

Jetzt gilt:
- **Während der Geste** (Pinch, Rad, Ziehen): wie bisher `transform: translate() scale()` auf `#stage`, damit es flüssig bleibt.
- **In Ruhe** (220 ms ohne Bewegung und ohne Finger): Die Uhr wird in der Zoomgröße neu aufgebaut. `--z` vervielfacht Breite und Schriftgrößen, `left`/`top` stehen in px, und auf `#stage` bleibt nur eine Verschiebung. Jeder Browser zeichnet Bilder und Text dann aus den Quellen in voller Größe (ab 1,15× die 3200-px-Ebenen aus `layers2x/`).
- Eine neue Geste kehrt nahtlos zur Transformation zurück. Doppelklick bzw. `0` setzt exakt auf die Ausgangslage zurück; es bleiben keine Inline-Stile übrig.

Geprüft in Chromium (iPad 1024×768 @2x, Telefon 390×844 @3x): Lage und Größe vor und nach dem Umschalten gleich (±0,1 px), Weiterzoomen und Verschieben aus dem Ruhezustand, Deckel per Tippen, Zurücksetzen. Test `tests/watch-zoom.test.mjs` 5/5. Safari auf echten Geräten kann nur Christian prüfen.

Grenze: Bei 5× auf großen Retina-Bildschirmen (Uhr breiter als 320 CSS-px) braucht es mehr als 3200 Bildpunkte; dort wird leicht hochskaliert.
