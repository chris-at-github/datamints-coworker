# Co-Worker in Claude Code (MCP)

Claude Code erreicht den Co-Worker über einen MCP-Server der App
(`/api/mcp`, Streamable HTTP, Servername `coworker`). In Ticket Forge kann
Claude Code Anforderungen anlegen, lesen, ändern und nachschärfen. Nach Odoo
überträgt nur die App. Über Ticket Access liest Claude Code einzelne
Odoo-Tickets, die du freigegeben hast.

## Einrichten

**Problem:** Claude Code soll den Co-Worker in allen eigenen Projekten nutzen.

**Vorgehen:**

1. Token erzeugen und in `.env` eintragen, dann den Dev-Server neu starten:

```bash
openssl rand -base64 32
# .env
COWORKER_MCP_TOKEN="…"
COWORKER_APP_URL="https://datamints-coworker.ddev.site:3000"
```

2. Server in Claude Code für alle Projekte (Scope `user`) eintragen:

```bash
claude mcp add --scope user --transport http coworker \
  https://datamints-coworker.ddev.site:3000/api/mcp \
  --header "Authorization: Bearer <COWORKER_MCP_TOKEN>"
```

3. Prüfen: `claude mcp get coworker` zeigt „✔ Connected“; in einer
   Sitzung listet `/mcp` den Server mit seinen Tools.

**Hinweise:**

- Ohne `COWORKER_MCP_TOKEN` antwortet die Route mit 503, mit falschem
  Token mit 401. Der Token steht danach in `~/.claude.json`, nie im Repository.
- Neuer Token: in `.env` ersetzen, Dev-Server neu starten, dann
  `claude mcp remove coworker -s user` und Schritt 2 wiederholen.
- Umstieg vom früheren Server `ticket-forge`: in `.env`
  `TICKET_FORGE_MCP_TOKEN` in `COWORKER_MCP_TOKEN` und `TICKET_FORGE_APP_URL`
  in `COWORKER_APP_URL` umbenennen, Dev-Server neu starten,
  `claude mcp remove ticket-forge -s user` und Schritt 2 ausführen.
  Freigegebene Tools in den Einstellungen heißen danach `mcp__coworker__…`.
- DDEV muss laufen; sonst meldet `claude mcp get` keine Verbindung.
- Scheitert die Verbindung am Zertifikat von DDEV (mkcert), Claude Code mit
  `NODE_EXTRA_CA_CERTS="$(mkcert -CAROOT)/rootCA.pem"` starten. Bei der
  Einrichtung im November 2026 war das nicht nötig.

## Geänderte Tools in einer laufenden Sitzung

**Problem:** Ein Tool hat ein neues Feld bekommen (z. B. `attachmentIds` bei
`ticket_access_draft_message`), Claude Code kennt es aber nicht und ruft das
Tool ohne das Feld auf.

**Vorgehen:** In der Sitzung `/mcp` öffnen und den Server `coworker` neu
verbinden (reconnect) oder eine neue Sitzung starten.

**Hinweise:**

- Claude Code lädt die Tool-Schemas beim Verbinden und behält sie für die
  ganze Sitzung; der Server antwortet zwar sofort mit dem neuen Schema,
  gefragt wird aber erst beim nächsten Verbinden.
- Nach Schemaänderungen an der Datenbank zusätzlich den Dev-Server neu
  starten, siehe [prisma.md](prisma.md#dev-server-nach-schemaänderungen-neu-starten).

## Tools von Ticket Forge

| Tool | Zweck |
| --- | --- |
| `create_requirement` | Rohtext anlegen; mit `prepare` (Standard) bereitet die KI der App auf |
| `get_requirement` | Alle Felder, KI-Rückmeldung, Odoo-Ticket, Link zur App |
| `list_requirements` | Nicht archivierte Anforderungen |
| `update_requirement` | Titel, Beschreibung, interne Beschreibung ändern |
| `refine_requirement` | Mit einer Anweisung über die KI der App nachschärfen |
| `get_ticket_guidelines` | Regeln aus `prompts/ticket-forge.md` für selbst geschriebene Tickets |

**Hinweise:**

- Beispiel in einer Sitzung: „Leg in Ticket Forge eine Anforderung aus dieser
  Mail an: …“. Claude Code antwortet mit dem Link zur Anforderung; übertragen
  wird in der App.
- Im Rohtext mit „intern:“ markierte Zeilen landen in der internen Beschreibung.
- Über MCP angelegte Anforderungen tragen in der Liste das Kennzeichen
  „Claude Code“.
- Undo, Archivieren und die Übertragung nach Odoo gibt es nur in der App.
- Claude Code fragt vor jedem Tool-Aufruf nach Erlaubnis, außer das Tool ist in
  den Einstellungen freigegeben.

## Tickets für Claude Code freigeben (Ticket Access)

**Problem:** Claude Code soll ein Odoo-Ticket lesen, z. B. weil im Commit
„O-8797“ steht, aber nur, wenn du dieses eine Ticket freigegeben hast.

**Vorgehen:**

1. Claude Code ruft `ticket_access_request` mit der Nummer auf (mit oder ohne
   Präfix, „O-8797“ oder „8797“). Du kannst es auch direkt darum bitten:
   „Fordere Zugriff auf O-8797 an.“
2. Die Anfrage erscheint unter **Ticket Access** als „Pending“; die Sidebar
   zeigt die Zahl offener Anfragen am Icon.
3. In der Liste **Grant** klicken. Gibt es zur Nummer ein Helpdesk-Ticket und
   eine Projektaufgabe, wählst du mit „Grant helpdesk ticket“ bzw. „Grant
   project task“ das richtige.
4. Claude Code liest das Ticket mit `ticket_access_read`.
5. Auf Wunsch schreibt Claude Code eine interne Notiz mit
   `ticket_access_add_note`, z. B. „Halte den Stand als Notiz in O-8797
   fest.“ Vor jedem anderen Schreibzugriff fragt es nach.
6. Unter einer freigegebenen Projektaufgabe legt Claude Code Unteraufgaben an
   (`ticket_access_create_subtask`), z. B. „Leg für den Safari-Bug eine
   Unteraufgabe in O-8797 an.“ Die Unteraufgabe ist sofort für Claude Code
   freigegeben.
7. Dateien wie Screenshots, Logs oder Excel-Dateien hängt Claude Code an
   eine neue Notiz, z. B. „Häng den Screenshot mit einer kurzen Erklärung
   an O-8797.“ Ablauf: `ticket_access_prepare_upload` liefert eine
   Upload-URL, Claude Code schickt die Datei per `curl` dorthin und übergibt
   die Upload-ID an `ticket_access_add_note`.
8. Eine Nachricht an den Kunden bereitet Claude Code nur als Entwurf vor
   (`ticket_access_draft_message`), z. B. „Entwirf eine Antwort an den Kunden
   in O-8797.“ Senden kannst nur du auf der Detailseite der Freigabe.
9. Titel, Beschreibung und interne Beschreibung jedes freigegebenen Tickets
   überarbeitet Claude Code mit `ticket_access_update`, z. B. „Ergänze in
   O-8797 die Umsetzungshinweise.“ Es zeigt dir die Änderung vorher und
   schreibt erst nach deiner Freigabe.

**Hinweise:**

- Benachrichtigungen: In Ticket Access einmal **Enable notifications**
  klicken. Der Browser meldet dann jede neue Anfrage einzeln mit Nummer und
  Titel (z. B. „7052: CP Test“), solange ein Co-Worker-Tab offen ist
  (Abfrage alle 3 Sekunden). Ein Klick öffnet die Übersicht. Anfragen, die
  beim Laden der Seite schon offen sind, werden nicht erneut gemeldet.
- **Revoke** beendet eine Freigabe sofort, **Reject** lehnt eine Anfrage ab.
  Eine Freigabe läuft nicht ab; jede gilt für genau ein Ticket, auch bei
  Unteraufgaben.
- Die Detailseite einer Freigabe zeigt das Log aller Aufrufe, auch
  abgelehnte Lesezugriffe nach einem Widerruf.
- Eine Freigabe kann Claude Code nie selbst erteilen.
- Notizen sind immer intern: Follower und Kunde bekommen keine Nachricht.
  Die Regeln dafür stehen in `prompts/ticket-access/comment.md`. Im Log
  führt „Note …“ direkt zur Notiz in Odoo.
- Löschen oder Ändern von Notizen gibt es nicht; das geht in Odoo selbst.
- Unteraufgaben gibt es nur unter Projektaufgaben und nur eine Ebene tief.
  Die Felder kommen aus den Standardwerten des Projekts; dazu: niemand
  zugewiesen, erste Phase, Priorität der Elternaufgabe, „In Projekt
  anzeigen“ gesetzt. Frist: die der Elternaufgabe, wenn sie noch in der
  Zukunft liegt, sonst heute + 7 Tage; eine abgelaufene Frist meldet Claude
  Code. Die Regeln stehen in `prompts/ticket-access/subtask.md`.
- Beim Ändern von Titel und Beschreibungen überarbeitet Claude Code den
  vorhandenen Text: Struktur und Formulierungen bleiben, gelöscht wird nur
  nach Rückfrage. Die Regeln stehen ebenfalls in
  `prompts/ticket-access/subtask.md`. Das Ticket wandert wie bei einer
  Notiz auf „In Bearbeitung“.
- Hat sich ein Feld in Odoo seit dem letzten `ticket_access_read` geändert,
  lehnt `ticket_access_update` ab; Claude Code muss neu lesen.
- Odoo speichert HTML, Claude Code schreibt Markdown. Was dabei verloren
  ginge (Bilder mit Größe, Farben, Schriftgrößen, Ausrichtung,
  Unterstreichung, Tabellen mit Listen oder Zeilenumbrüchen in Zellen),
  nennt `ticket_access_read` an der Beschreibung. Das Update schreibt so ein
  Feld nur mit `acceptFormattingLoss` nach Rückfrage. Einfache Tabellen
  bleiben als Markdown-Tabelle erhalten.
- Jedes Update legt einen Vorher-Stand als rohes HTML an, der einen Tag
  lang bleibt. `ticket_access_restore` schreibt ihn unverändert zurück,
  z. B. wenn ein Update die Formatierung zerstört hat; `ticket_access_read`
  listet die Stände. Abgelaufene Stände räumt der nächste Aufruf weg.
- Unteraufgaben oder Tickets löschen geht nur in Odoo selbst.
- In der Übersicht steht eine angelegte Unteraufgabe als eigene Freigabe mit
  Link zur Freigabe der Elternaufgabe; ein Widerruf der Elternaufgabe lässt
  sie bestehen. Im Log führt „Task …“ direkt zur Aufgabe in Odoo.
- Dateien: erlaubt sind PNG, JPG/JPEG, WebP, GIF, PDF, XLSX, CSV, TXT, LOG,
  JSON und MD bis 5 MB; der Inhalt muss zur Endung passen. Die Datei geht
  per `curl` an den Co-Worker statt als Base64 durch das Modell; so braucht
  `curl` weder den MCP-Token noch eine Umgebungsvariable.
- Die Upload-URL gilt 10 Minuten und genau einmal. Bis zur Notiz liegt die
  Datei in `tmp/ticket-access-uploads/` (nicht in Git), höchstens eine
  Stunde; danach und direkt nach dem Anhängen wird sie gelöscht. Es gibt
  keinen Cronjob: Abgelaufenes räumt der nächste Upload- oder Notiz-Aufruf
  mit weg.
- Dateien gibt es nur zusammen mit einer neuen Notiz, die sie kurz erklärt;
  Anhänge ändern oder löschen geht nur in Odoo. Im Log führt „File …“ zum
  Download in Odoo.
- Kundennachricht: In der Übersicht steht „Draft to check“, der Browser
  meldet „Draft: <Nummer> <Titel>“ (Klick öffnet die Detailseite). Dort
  stehen Text (Markdown), Vorschau und die Empfänger; „Send …“ zeigt beides
  noch einmal zur Bestätigung, „Discard“ löscht den Entwurf.
- Empfänger bestimmt allein Odoo: alle Follower mit dem Abo „Diskussionen“
  außer dir. Falsche Empfänger (z. B. `rechnung@`) in Odoo als Follower
  entfernen, dann „Reload“. Ändern sich die Empfänger zwischen Dialog und
  Senden, sendet der Co-Worker nicht und zeigt die neue Liste.
- Anhänge: Dateien vorab ins Ticket laden (in Odoo oder per Notiz). Claude
  Code wählt sie mit dem Entwurf aus (`attachmentIds`), auf der Detailseite
  lassen sie sich per Checkbox ändern und mit „Save“ speichern. Ein neuer
  Entwurf von Claude Code ersetzt auch die Auswahl. Odoo verknüpft die
  bestehenden Anhänge mit der Nachricht, ohne Kopie; dadurch sieht der Kunde
  auch Dateien, die bisher nur an einer internen Notiz hingen. Ab 3 MB
  zusammen erscheint eine Warnung, senden geht trotzdem. „Reload“ liest
  Empfänger und Anhänge neu; fehlt ein gewählter Anhang beim Senden, sendet
  der Co-Worker nicht.
- Erlaubt sind Absätze, Zeilenumbrüche, Listen, fett/kursiv und Links
  (`http`, `https`, `mailto`); Überschriften, Tabellen, Code, Zitate und
  Bilder lehnt der Co-Worker ab. Die Signatur von Odoo kommt beim Versand
  dazu und fehlt in der Vorschau. Je Ticket gibt es einen Entwurf; ein neuer
  von Claude Code überschreibt ihn, auch deine Änderungen. Die Regeln stehen
  in `prompts/ticket-access/customer-message.md`.
- Phase und Fortschritt: Schreibt Claude Code eine Notiz oder einen
  Entwurf, wechselt das Ticket selbst (nie die Hauptaufgabe) auf
  „In Bearbeitung“ und mindestens 10 % Fertigstellungsgrad, wenn es in einer
  frühen Phase steht (vor „In Bearbeitung“). Aus „Warten auf Kundeninfo“ und
  „Zur Abnahme“ geht es nur mit einem neuen Entwurf zurück, bei Notizen nur
  mit `resumeWork` nach Rückfrage. „Erledigt“, „Storniert“ und „Archiv“
  bleiben. Im Sendedialog wählt „Stage after sending“ „Zur Abnahme“ (90 %)
  oder „Warten auf Kundeninfo“; Claude Code schlägt die Phase mit dem Entwurf
  vor. Phasen werden per Name im Team bzw. Projekt gesucht (ohne Emojis und
  Groß-/Kleinschreibung); fehlt eine, ändert sich nichts und der Log zeigt
  einen Eintrag „Stage changed“ mit dem Grund. Hat ein Team oder Projekt
  weder „Zur Abnahme“ noch „Warten auf Kundeninfo“, bietet „Stage after
  sending“ alle offenen Phasen außer der aktuellen an (ohne „Erledigt“,
  „Storniert“, „Archiv“); der Fertigstellungsgrad bleibt dabei. Die erste
  Schaltfläche trägt den Namen der aktuellen Phase und lässt sie
  unverändert; wird die gewählte Phase nicht mehr angeboten, ist wieder sie
  gewählt. Der Sendedialog liest die Phasen beim Öffnen neu.
- `ticket_access_read_attachment` liest jeden Anhang des Tickets, auch von
  Kunden: Bilder als Bild, Textdateien als Text (ab 100 KB gekürzt), PDF,
  XLSX und Dateien über 5 MB nur als Metadaten.

| Tool | Zweck |
| --- | --- |
| `ticket_access_request` | Freigabe für eine Nummer anfordern; optional `type` (`helpdesk`/`project`) |
| `list_ticket_access` | Aktive Freigaben |
| `ticket_access_read` | Ticket als Markdown: Beschreibungen (mit Hinweis auf verlorene Formatierung), Unterhaltung mit internen Notizen (je Nachricht die Odoo-ID), Anhänge, Unteraufgaben, Vorher-Stände des letzten Tages; eigene Notizen und Unteraufgaben markiert |
| `ticket_access_comment_rules` | Regeln für interne Notizen |
| `ticket_access_add_note` | Interne Notiz als Markdown anlegen, optional mit Upload-IDs als Anhänge |
| `ticket_access_prepare_upload` | Einmalige Upload-URL und `curl`-Befehl für eine Datei |
| `ticket_access_read_attachment` | Einen Anhang lesen: Bild, Text oder Metadaten |
| `ticket_access_message_rules` | Regeln für Nachrichten an den Kunden |
| `ticket_access_draft_message` | Entwurf einer Kundennachricht speichern, optional mit Anhängen des Tickets (senden nur in der App) |
| `ticket_access_subtask_rules` | Regeln für Unteraufgaben und das Überarbeiten von Tickets |
| `ticket_access_create_subtask` | Unteraufgabe unter einer Projektaufgabe anlegen |
| `ticket_access_update` | Titel oder Beschreibungen eines freigegebenen Tickets überarbeiten; optional `acceptFormattingLoss`, `resumeWork` |
| `ticket_access_restore` | Vorher-Stand eines Updates (bis einen Tag alt) unverändert zurückschreiben |
