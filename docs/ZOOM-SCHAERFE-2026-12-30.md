# Scharfes Zoomen · 30. Dezember 2026

Christian Köhler, ursprünglicher Schöpfer.

Befund Christian: Beim Heranzoomen im Weather-Station-Premium-Fenster verliert die Uhr erheblich an Details.

Ursache: `#stage` hatte dauerhaft `will-change:transform`. Browser behalten eine so markierte Ebene in der Auflösung, in der sie zuerst gezeichnet wurde. Ein 3- bis 5-facher Zoom vergrößert dann nur dieses Bild, statt die hoch aufgelösten Ebenen (`layers2x`, 3200 px breit) neu zu zeichnen. Bei den Zeigern und der Unruh gilt dasselbe.

Änderung (`watch-zoom.js`, beide Seiten): Die Ebene ist nur noch hervorgehoben, solange sich die Ansicht bewegt (Klasse `moving`). Etwa 0,2 s nach Ende von Pinch, Mausrad oder Doppelklick fällt sie weg, und der Browser zeichnet in der neuen Vergrößerung scharf neu. Bei vergrößerter, ruhender Ansicht sind auch Zeiger und Unruh nicht mehr hervorgehoben. Die Bilder sind unverändert.

`node --test tests/watch-zoom.test.mjs`: 4 Tests bestanden, einer davon neu. Echte Geräte (iPad, Android, Companion-App) prüft Christian.
