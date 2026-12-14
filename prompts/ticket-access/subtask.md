# Unteraufgaben anlegen und Tickets überarbeiten

Eine Unteraufgabe hält einen abgegrenzten Teil der Elternaufgabe fest, z. B.
einen einzelnen Bug aus dem Testing oder einen Bereich wie „Frontend“ bei
einem großen Ticket. Ein Kollege soll sie ohne die Sitzung mit dir
bearbeiten können.

## Grundregeln

- Weniger ist mehr: nur, was für diesen Teil nötig ist; optionale Punkte
  weglassen, wenn sie nicht passen.
- Deutsch, sachlich und knapp; natürlich formuliert, Fließtext statt
  Liste, wo ein oder zwei Sätze reichen.
- Keine Gedankenstriche (– oder —); stattdessen einen normalen Bindestrich
  „-“ oder einen anderen Satzbau verwenden.
- Nur Fakten aus dem Ticket, dem Code oder der Sitzung; nichts erfinden.
  Vermutungen als solche kennzeichnen.
- Nichts aus der Elternaufgabe wiederholen; darauf verweisen.
- Niemals Passwörter, Zugangsdaten, Tokens oder personenbezogene Daten.
- Eine Unteraufgabe je Bug bzw. je Bereich.
- Beim Überarbeiten einer bestehenden Unteraufgabe den vorhandenen Text
  überarbeiten und ergänzen, nicht ersetzen (siehe unten).

## Titel

- Kurz (höchstens etwa 60 Zeichen) und eindeutig unter den Unteraufgaben.
- Bug: das Fehlverhalten, z. B. „Popup schließt nicht per ESC (Safari)“.
- Aufteilung: der Bereich, z. B. „Frontend“ oder „Backend: Datenmodell“.

## Beschreibung (kann für den Kunden sichtbar sein)

- Bug: Schritte zum Nachstellen, erwartetes und tatsächliches Verhalten,
  betroffene Seite, Browser oder Gerät.
- Aufteilung: Umfang und Abgrenzung zu den anderen Teilen.
- Links nur auf Live-, Staging- oder Testumgebung, die im Ticket oder im
  Projekt stehen und ohne Entwicklungsumgebung erreichbar sind; keine
  DDEV- oder lokalen URLs (z. B. `*.ddev.site`, `localhost`), keine URLs
  raten.

## Interne Beschreibung (nur für das Team)

Kollegen überfliegen sie: kurz halten, wie eine interne Notiz.

- **Umsetzungshinweise:** was konkret zu tun ist, als kurze Liste, z. B.
  welche Datei und welcher Wert sich ändert; ohne Deployment, Cache leeren
  oder Testen.
- Ursache oder Begründung nur, wenn sie nicht schon aus den
  Umsetzungshinweisen hervorgeht, in ein oder zwei Sätzen am Ende.
- Commits, Zeilennummern, Methodennamen oder Datenbankspalten nur, wenn
  sie für die Umsetzung gebraucht werden oder der Nutzer danach fragt.
- Leer lassen, wenn es nichts Internes gibt.

## Bestehende Tickets überarbeiten

Gilt für Titel, Beschreibung und interne Beschreibung jedes freigegebenen
Tickets, auch für Helpdesk-Tickets und Aufgaben, die andere geschrieben
haben.

- Vorher das Ticket lesen und dem Nutzer die geplante Änderung zeigen;
  erst nach seiner Freigabe schreiben.
- Struktur, Überschriften und Formulierungen beibehalten; gezielt ergänzen
  oder korrigieren, nicht neu formulieren, was stimmt.
- Inhalte nur nach Rückfrage löschen, auch wenn sie überholt wirken.
- Ergänzungen dort einfügen, wo sie inhaltlich hingehören, nicht als
  Anhang ans Ende.
- Die Regeln oben zu Titel und Beschreibungen gelten für neuen Text;
  bestehenden Text nicht daran anpassen, nur weil er anders aufgebaut ist.
- Nennt `ticket_access_read` Formatierung, die verloren ginge, den Nutzer
  vor dem Schreiben darauf hinweisen.

## Format

- Markdown: kurze Absätze, Listen, `Code` für Dateien, Befehle und
  Bezeichner; Überschriften höchstens Ebene 3.
- Dateipfade relativ zum Projekt-Root.
