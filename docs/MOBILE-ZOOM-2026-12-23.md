# Mobiler Zoom · 23. Dezember 2026

Christian Köhler, ursprünglicher Schöpfer.

Die normale Uhr und die persönliche Fassung `/ac/` verwenden `watch-zoom.js` gemeinsam. Der bisherige native Browser-Pinch war in eingebetteten Dialogen nicht zuverlässig verfügbar. Pointer-Ereignisse übernehmen nun Zwei-Finger-Zoom um den Gestenmittelpunkt und Ein-Finger-Verschieben der vergrößerten Ansicht. Die Vergrößerung ist auf 1× bis 5× begrenzt. Pointer-Cancel und abgeschlossene Verschiebungen oder Pinch-Gesten lösen keinen Deckelklick aus. Die vorhandenen Mausrad-, Doppelklick-, Zieh- und Tastaturwege bleiben verfügbar. Originalbilder und höher aufgelöste Ebenen bleiben erhalten.

`node --test tests/watch-zoom.test.mjs`: 3 Tests bestanden. Geprüft sind Gestenmittelpunkt, Pan nach Pinch, versehentliche Deckelaktivierung, Zoomgrenzen, Zurücksetzen, Wheel/Doppelklick, Abbruch und Aufräumen.

Edge Chromium prüfte mit echten simulierten Touch-Eingaben im eingebetteten persönlichen Uhrendialog 390 × 844 und 768 × 1024: Vergrößerung auf 3×, anschließend Verschieben mit einem Finger, Zurücksetzen und weiter erreichbarer Dialogschluss. Bei 1024 × 768 wurde der Mausrad-Zoom geprüft. Die normale Fassung wurde zusätzlich mit einer Pinch-Geste geöffnet. Es wurden die tatsächlichen Originaldateien in einem lokalen Testserver verwendet, keine nachgezeichnete Uhrenattrappe.

Der unveränderte Kalenderablauf wurde an 31.12. 23:59:59, 01.01. 00:00:00/09/10, 03.01., 06.01. und 07.01. im Browser mit fest gesetzter Testzeit geprüft. Der persönliche Gruß bleibt bis 00:00:09 unsichtbar und wird ab 00:00:10 über drei Sekunden eingeblendet. Das Produkt erhält keine Demo-Parameter oder Testzeit.

Echte iPad-/Safari-/Companion-Geräte sind damit noch nicht abgenommen. Die Touch-Nachweise sind ausdrücklich Browseremulation.

Exakter vorheriger Quellstand: `00964442370f2d5fb10f385f48aaad40f8671f46`. Der zeitgleiche WSP-Dialog V3.8.48 entfernt seine dauerhafte zusätzliche Signierung und verwendet die persönliche Live-Adresse mit `sig=newyear`.
