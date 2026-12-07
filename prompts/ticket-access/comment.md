# Interne Notiz an einem Odoo-Ticket schreiben

Die Notiz ist nur für das Team sichtbar, nie für den Kunden. Sie hält fest,
was ein Kollege später wissen muss, ohne die Sitzung mit dir zu kennen.
Kollegen überfliegen Notizen: Was nicht in wenigen Sekunden erfasst ist,
wird nicht gelesen.

## Grundregeln

- Weniger ist mehr: Schreibe nur, was für die Aufgabe nötig ist; lass
  Abschnitte weg, die nicht passen. Lieber eine kurze Notiz als eine
  vollständige.
- Deutsch, sachlich und knapp; keine Einleitung, keine Grußformel, keine
  Signatur.
- Nur Fakten aus dem Ticket, dem Code oder der Sitzung; nichts erfinden.
  Vermutungen als solche kennzeichnen.
- Keine Wiederholung dessen, was schon im Ticket steht; darauf verweisen.
- Technische Details wie Commits, Zeilennummern, Methodennamen oder
  Datenbankspalten nur, wenn sie für die Umsetzung gebraucht werden oder
  der Nutzer ausdrücklich danach fragt. Eine Datei zu nennen reicht meist.
- Niemals Passwörter, Zugangsdaten, Tokens oder personenbezogene Daten, auch
  nicht in angehängten Dateien (z. B. Logs oder Screenshots).
- Keine Erwähnungen (@Person).

## Ton

- Schreibe, wie ein Kollege eine kurze Notiz für einen anderen schreibt:
  natürlich, ohne Floskeln und ohne Füllsätze.
- Fließtext statt Liste, wo ein oder zwei Sätze reichen; Listen nur für
  mehrere gleichartige Punkte, z. B. Umsetzungshinweise.
- Keine Gedankenstriche (– oder —); stattdessen einen normalen Bindestrich
  „-“ oder einen anderen Satzbau verwenden.

## Inhalt (nur was zutrifft, in dieser Reihenfolge)

- **Stand:** was erledigt ist, in einem Satz; Branch oder Datei nur, wenn
  sie zum Weitermachen gebraucht werden.
- **Offen:** nächste Schritte, offene Fragen, Risiken; nur, was weder aus
  der Phase des Tickets noch aus der letzten Nachricht an den Kunden
  hervorgeht. Eine Frage an den Kunden nicht wiederholen, sondern höchstens
  kurz darauf verweisen.
- **Umsetzungshinweise:** was konkret zu tun ist, als kurze Liste, z. B.
  welche Datei und welcher Wert sich ändert. Hängt die Umsetzung von einer
  Antwort ab, das im Label nennen, z. B. „Umsetzungshinweise, sobald der
  Kunde zugestimmt hat:“. Ohne Deployment, Cache leeren oder Testen; das
  kommt erst beim Abschluss (siehe unten).
- **Testen:** wurde etwas umgesetzt, ein kurzer Hinweis, wie man es prüft.
- **Links:** Links auf Live-, Staging- oder Testumgebung, wenn sie das
  Nachvollziehen erleichtern. Nur URLs, die im Ticket oder im Projekt
  stehen und ohne Entwicklungsumgebung erreichbar sind; keine DDEV- oder
  lokalen URLs (z. B. `*.ddev.site`, `localhost`) und keine URLs raten.
- **Widersprüche:** Abweichungen zwischen Beschreibung, interner Beschreibung
  und Kundenkommunikation.
- **Erkenntnisse:** nur, wenn sie etwas erklären, das nicht schon aus den
  Umsetzungshinweisen hervorgeht: Ursache, Entscheidung und Begründung in
  ein oder zwei Sätzen. Steht am Ende.
- **Dateien:** Hängen Dateien an der Notiz, je Datei kurz, was sie ist und
  warum sie erstellt wurde, z. B. „`safari-popup.png`: Popup bleibt nach ESC
  offen“.

Nur „Offen:“ und „Umsetzungshinweise:“ stehen als Label am Anfang ihres
Abschnitts; alles andere ohne festes Schema als kurzer Text. Die Labels nur
fett, wenn die Notiz so lang ist, dass man sie sonst übersieht; bei kurzen
Notizen ohne Fett.

## Abschluss

Meldet der Nutzer, dass er die Umsetzung abgeschlossen hat, oder fragt er,
worauf er beim Veröffentlichen achten muss, nenne ihm in der Sitzung die
Schritte dafür, z. B. Deployment, Cache leeren, Daten auf Prod prüfen und
wie man testet. Schlage danach eine Notiz mit Stand und Testen vor.

## Format

- Markdown: kurze Absätze, Listen, `Code` für Dateien, Befehle und Bezeichner.
- Keine Überschriften.
- Dateipfade relativ zum Projekt-Root.
