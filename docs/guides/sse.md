# Server-Sent Events (SSE)

Ticket Access meldet Änderungen per Server-Sent Events an den Browser: eine
dauerhaft offene HTTP-Verbindung, über die nur der Server sendet. Der Browser
öffnet sie mit `EventSource` und verbindet sich nach einem Abbruch selbst neu.

Beteiligte Dateien:

- `src/lib/ticket-access-events.ts` — Listener-Set auf `globalThis`,
  `emitAccessChanged()` und `onAccessChanged()`
- `src/app/api/ticket-access/events/route.ts` — der Stream
- `src/modules/TicketAccess/usePendingAccessCount.ts` — der `EventSource` in der Sidebar

## Stream im Terminal ansehen

**Problem:** Prüfen, ob der Server Ereignisse sendet.

**Vorgehen:**

```bash
ddev exec curl -sN http://localhost:3000/api/ticket-access/events
```

**Hinweise:**

- `-N` schaltet die Pufferung von curl ab, sonst erscheint nichts.
- Direkt nach dem Verbinden kommt `: connected`, alle 25 s `: heartbeat`.
  Zeilen mit `:` am Anfang sind Kommentare, die `EventSource` ignoriert.
- Eine Änderung (z. B. ein MCP-Aufruf von Claude Code) erzeugt
  `event: change` mit leerem `data:`.
- Beenden mit `Strg+C`.

## Neue Änderung melden

**Problem:** Eine neue Funktion schreibt Ticket-Access-Daten; Badge und offene
Seiten sollen sich aktualisieren.

**Vorgehen:** Nach dem Schreiben in der Repository-Funktion aufrufen:

```ts
import { emitAccessChanged } from "@/lib/ticket-access-events";

emitAccessChanged();
```

**Hinweise:**

- Regel: Jede schreibende Funktion in `ticket-access-repository.ts` und
  `ticket-access-drafts.ts` meldet die Änderung — dann gilt sie für MCP-Tools
  und Oberfläche gleichermaßen.
- Das Ereignis trägt keine Daten. Der Browser liest danach einmal
  `/api/ticket-access/pending` und lädt eine offene Ticket-Access-Seite neu
  (`router.refresh()`).

## Stolpersteine in Next.js

**Problem:** Der Stream bleibt stumm oder hängt.

**Hinweise:**

- Next.js schickt die Header erst mit dem ersten Chunk. Ohne das sofortige
  `: connected` gilt die Verbindung im Browser erst beim ersten Ereignis als offen.
- Proxys wie der DDEV-Router schließen stille Verbindungen; dagegen hilft der
  Heartbeat.
- Beim Schließen des Tabs feuert `request.signal` das Ereignis `abort`; dort
  Listener und Intervall entfernen, sonst sammeln sie sich an.
- Das Listener-Set liegt im Arbeitsspeicher des einen Node-Prozesses. Mit
  mehreren Server-Prozessen bräuchte es einen gemeinsamen Kanal (z. B. Redis
  Pub/Sub).
- Nach einem Neustart des Dev-Servers verbindet sich der Browser nach ein paar
  Sekunden selbst neu und liest die offenen Anfragen einmal nach.
