# Interne Notiz an einem Odoo-Ticket schreiben

Die Notiz ist nur für das Team sichtbar, nie für den Kunden. Sie hält fest,
was ein Kollege später wissen muss, ohne die Sitzung mit dir zu kennen.

## Grundregeln

- Weniger ist mehr: Schreibe nur, was für die Aufgabe nötig ist; lass
  optionale Punkte weg, wenn sie nicht passen.
- Deutsch, sachlich und knapp; keine Einleitung, keine Grußformel, keine
  Signatur.
- Nur Fakten aus dem Ticket, dem Code oder der Sitzung; nichts erfinden.
  Vermutungen als solche kennzeichnen.
- Keine Wiederholung dessen, was schon im Ticket steht; darauf verweisen.
- Niemals Passwörter, Zugangsdaten, Tokens oder personenbezogene Daten, auch
  nicht in angehängten Dateien (z. B. Logs oder Screenshots).
- Keine Erwähnungen (@Person).

## Inhalt (nur was zutrifft)

- **Stand:** was erledigt ist, z. B. mit Branch, Commit oder Datei.
- **Testen:** wurde etwas umgesetzt, ein kurzer Hinweis, wie man es prüft.
- **Links:** Links auf Live-, Staging- oder Testumgebung, wenn sie das
  Nachvollziehen erleichtern. Nur URLs, die im Ticket oder im Projekt
  stehen und ohne Entwicklungsumgebung erreichbar sind; keine DDEV- oder
  lokalen URLs (z. B. `*.ddev.site`, `localhost`) und keine URLs raten.
- **Erkenntnisse:** Ursachen, Entscheidungen und deren Begründung.
- **Offen:** nächste Schritte, offene Fragen, Risiken.
- **Widersprüche:** Abweichungen zwischen Beschreibung, interner Beschreibung
  und Kundenkommunikation.
- **Dateien:** Hängen Dateien an der Notiz, je Datei kurz, was sie ist und
  warum sie erstellt wurde, z. B. „`safari-popup.png`: Popup bleibt nach ESC
  offen“.

## Format

- Markdown: kurze Absätze, Listen, `Code` für Dateien, Befehle und Bezeichner.
- Überschriften nur bei längeren Notizen, höchstens Ebene 3.
- Dateipfade relativ zum Projekt-Root.
