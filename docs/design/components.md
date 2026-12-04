# Komponenten und Muster – Co-Worker

Referenz für neue Screens. Entstanden aus den abgestimmten Entwürfen von **Ticket Access**,
**Timesheet** und **Ticket Forge** (Dezember 2026).

- **CSS:** `components.scss` (setzt `_root.scss` voraus). Klassen dort nicht umbenennen, sondern
  wiederverwenden. Neue Komponenten nach demselben Schema ergänzen.
- **Regeln und Tokens:** `styleguide.md` und `_root.scss`. Bei Widerspruch gilt `_root.scss`.
- **Visuelle Referenz:** die Prototypen „Ticket Access Entwurf.html“, `timesheet.html` und
  `ticket-forge.html` (jeweils mit Komponentenseite unter „Components“).

UI-Texte sind englisch. Die Markup-Beispiele unten sind verbindlich: gleiche Klassen, gleiche
Struktur, gleiche ARIA-Attribute. Icons stammen aus Lucide (`<svg class="icon" viewBox="0 0 24 24"
aria-hidden="true">…</svg>`); im Beispiel steht nur der Icon-Name.

Aufbau von `components.scss`: Basis und Komponenten aus Ticket Access → Ergänzungen (Timesheet,
Ticket Forge) → **Module** (bereichsbezogene Bausteine, nur in einem Bereich verwendet).

---

## 1. Gestaltungsprinzipien (aus den Reviews)

**Flächen statt Linien**
- Keine Schatten. Container, Cards und Buttons haben keinen Rahmen.
- Gruppen werden über Themes getrennt: grauer Bereich (`data-theme="muted"`) mit weißen Karten.
- Trennlinien nur mit `--theme-ruler-subtle` (dezent) oder `--theme-ruler`, und nur wo nötig.
- Rahmen gibt es nur als **Markierung**:
  - Auswahl: 2px `--theme-primary` (Segment-Auswahl, Auswahlkarte, markierte Zeile)
  - aktuelles Element: 2px `--theme-border` (z. B. das gerade gesetzte Ticket im Ticket-Picker),
    damit Orange frei bleibt für Fokus und aktive Auswahl
  - Fehler: `--theme-error`
  - Fokus: Outline

**Wenig Text, klare Hierarchie**
- Keine Erklärsätze unter Überschriften, keine Beschreibung unter dem Seitentitel, keine
  Hinweistexte neben Buttons. Wenn eine Erklärung nötig ist: Tooltip (`data-tooltip`) oder Hinweis
  unter dem Feld-Label.
- **Keine Sichtbarkeits-Hinweise** („Visible to the customer“, „Internal“, „Only for you“). Die
  Feldnamen reichen; das Tool richtet sich an Leute, die das wissen.
- Wichtig ist der Titel. Nummer, Projekt, Zeit und Status sind Nebeninformation: klein
  (`--font-size-xsmall`), grau (`--theme-text-muted`), in einer Zeile.
- Status wird in Listen nicht als Spalte gezeigt; er ergibt sich aus dem Abschnitt
  („Needs you“, „Active“, „Revoked“). Zusatzinfos als Tag in der Meta-Zeile.
  **Ausnahme:** Arbeitstabellen wie `.time-sheet` zeigen den Status je Zeile als Icon mit Tooltip
  (`.entry-status`); nur Fehler sind farbig.
- Zähler immer als `.indicator`. **Nicht in Buttons:** Statt „Transfer (3)“ steht die Anzahl als
  `.action-bar__note` daneben („3 selected“).
- Nebensächliche Bereiche (inaktive Einträge, Widerrufenes, Archiv, Protokoll) als `.collapsible`,
  standardmäßig zugeklappt.

**Schrift**
- Hervorhebung immer `--font-weight-semibold` (500). 600 wird nicht verwendet.
- Feld-Labels, Gruppen-Labels der Navigation, Spaltenköpfe und Begriffe der Meta-Liste:
  Großbuchstaben, `--font-size-xsmall`, 500, Buchstabenabstand 0.08em, `--theme-text-subtle`.
- Kompakte UI (kleine Buttons, Tags, Zusatzzeilen, Tabellenzellen, Tooltips):
  `--font-line-height-compact`.

**Farbe Orange (`--theme-primary`)** nur für:
- die Hauptaktion eines Bereichs (`.button--primary`), z. B. „Send …“, „Transfer to Odoo“,
- `.indicator--primary`, wenn etwas auf die Nutzerin/den Nutzer wartet,
- Hover und Fokus von Text-Links (Titel, Ticketnummer),
- Markierung der Auswahl (Segment-Auswahl, Auswahlkarten, markierte Zeilen) und Fokus von
  Formularfeldern,
- Akzente von Checkbox und Radio (`accent-color`).

**Icons:** Lucide, `stroke-width: 1.5`, Farbe `currentColor`.

**Buttons**
- Normale Buttons 38px hoch, kleine Buttons (`--small`) 31px. Icon-Buttons quadratisch, gleich hoch.
- In Listenzeilen nur kleine Buttons.
- Icon-Buttons in **Kartenlisten** (`.card-list`) gefüllt (Default), damit sie sich von grauen
  Flächen abheben. In **Arbeitstabellen** (`.time-sheet`) Ghost; sie erscheinen erst beim
  Überfahren oder Fokus der Zeile.
- Reihenfolge in Aktionsleisten: Hauptaktion links, dann sekundäre Aktion, destruktive Aktion
  (Ghost, z. B. „Discard“, „Unlink …“) ganz rechts.
- Pro Bereich ein „Reload“ oben rechts, nicht ein Reload je Liste.
- Kein Bestätigungsdialog für umkehrbare oder kleine Aktionen:
  - „Revoke“ und „Delete“ in Listen mit Inline-Bestätigung („Revoke?“, „Delete?“,
    `.button--danger`, 3 s),
  - Archivieren und Löschen gefüllter Zeilen mit Toast und „Undo“ (`.toast__action`).

**Dialoge**
- Schließen-Button oben rechts (`.dialog__close`, Ghost, Icon `x`, Tooltip links), **kein
  „Cancel“** im Footer. Esc schließt ebenfalls.
- Der Footer hat dasselbe Theme wie der Inhalt (in der Regel `muted`). Weiß bleibt nur der Kopf.
  Kurze Rückfragen ohne Inhalt (`.dialog--small`) behalten den weißen Footer.
- Kopf und Footer bleiben stehen, nur der Inhalt scrollt.
- Auf dem Desktop am Kopf verschiebbar; die Position wird beim Schließen zurückgesetzt.

---

## 2. App-Rahmen

Seitenleiste im Theme `muted`, Hauptbereich `default`. Navigation in Gruppen mit Label.
Unter 60rem wird die Seitenleiste zur schmalen Icon-Leiste links: Labels versteckt, Name als
Tooltip rechts daneben (`data-tooltip` + `data-tooltip-position="right"`, nur in der Icon-Leiste
sichtbar), Gruppen durch dezente Linien getrennt, Zähler als Badge am Icon.

```html
<div class="app">
  <aside class="app__sidebar" data-theme="muted">
    <div class="brand">
      <span class="brand__logo" data-theme="dark" aria-hidden="true">[sprout]</span>
      <span class="brand__name">Co-Worker<span class="brand__claim">datamints</span></span>
    </div>
    <nav class="app__navigation" aria-label="Main">
      <div>
        <div class="navigation__group" id="nav-time">Time</div>
        <div class="navigation" role="group" aria-labelledby="nav-time">
          <a class="navigation__item navigation__item--active" aria-current="page" href="/timesheet" data-tooltip="Timesheet" data-tooltip-position="right">[clock]<span class="navigation__label">Timesheet</span></a>
        </div>
      </div>
      <div>
        <div class="navigation__group" id="nav-tickets">Tickets</div>
        <div class="navigation" role="group" aria-labelledby="nav-tickets">
          <a class="navigation__item" href="/ticket-forge" data-tooltip="Ticket Forge" data-tooltip-position="right">[hammer]<span class="navigation__label">Ticket Forge</span></a>
          <a class="navigation__item" href="/ticket-access" data-tooltip="Ticket Access" data-tooltip-position="right">[key-round]<span class="navigation__label">Ticket Access</span><span class="indicator indicator--primary navigation__count" aria-label="4 items need you">4</span></a>
        </div>
      </div>
    </nav>
  </aside>
  <main class="app__main" data-theme="default">…</main>
</div>
```

Icons der Bereiche: Timesheet `clock`, Ticket Forge `hammer`, Ticket Access `key-round`, Logo `sprout`.

---

## 3. Seitenmuster

### 3.1 Listen-Seite (Übersicht)

Reihenfolge: Seitenkopf → optional Hinweisleiste → Tabs → Abschnitte.

```html
<header class="page-header">
  <div class="page-header__text"><h1 class="page-header__title">Ticket Forge</h1></div>
  <div class="page-header__actions"><button class="button button--primary" type="button">[plus]<span>New</span></button></div>
</header>

<div class="notice">
  <span class="notice__text">[bell]Get a browser notification when …</span>
  <button class="button button--small" type="button">[bell]<span>Enable notifications</span></button>
</div>

<div class="toolbar">
  <div class="tabs" role="tablist" aria-label="Filter">
    <button class="tabs__item" type="button" role="tab" aria-selected="true">All <span class="indicator">13</span></button>
    <button class="tabs__item" type="button" role="tab" aria-selected="false">To do <span class="indicator indicator--primary">4</span></button>
  </div>
</div>

<section class="list-section" aria-labelledby="h-needs">
  <h2 class="list-section__heading" id="h-needs">Needs you <span class="indicator indicator--primary">4</span></h2>
  <div class="list-section__panel" data-theme="muted">
    <div class="card-list" role="list">
      <div class="card-list__item" role="listitem">
        <div class="list-row">
          <div class="list-row__main">[Ticket-Zelle, 4.3]</div>
          <div class="list-row__actions">
            <button class="button button--small" type="button">[check]<span>Grant</span></button>
            <button class="button button--small button--icon" type="button" data-tooltip="Reject request" aria-label="Reject request 2769">[x]</button>
          </div>
          <!-- optional über die volle Breite: Auswahlkarten oder Fehlermeldung -->
          <div class="list-row__full">…</div>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="list-section list-section--tight" aria-label="Revoked">
  <details class="collapsible" data-theme="muted">
    <summary class="collapsible__summary">[chevron-right, Klasse collapsible__chevron]<span>Revoked and rejected</span><span class="indicator">3</span></summary>
    <div class="collapsible__content"><div class="card-list" role="list">…</div></div>
  </details>
</section>
```

- Unterelemente (z. B. Unteraufgaben) teilen sich die Karte mit dem Eltern-Eintrag:
  zweite `.list-row.list-row--child` im selben `.card-list__item`, mit Icon
  `corner-down-right` (Klasse `list-row__corner`) vor der Ticket-Zelle.
- `.list-row--muted` für abgeschlossene Einträge, `.list-row--flash` nach einer Änderung.
- `.list-section--tight` direkt nach einem anderen Abschnitt, wenn nur ein `.collapsible` folgt.
- Sammelaktion in einem aufklappbaren Bereich: `.inline-bar` (Text links, kleiner Button rechts).
- Leer: `<div class="empty-state">[inbox]<span>Nothing waiting …</span></div>`.
- Aktionsleiste direkt im `.list-section__panel` (z. B. Timesheet): `.action-bar` passt sich dem
  kleineren Innenabstand an.

### 3.2 Detail-Seite

```html
<header class="detail-header">
  <a class="back-link" href="/ticket-access">[arrow-left]Back to the list</a>
  <div class="detail-header__main">
    <div class="detail-header__ticket">[Ticket-Zelle mit .ticket--large und <h1> als Titel]</div>
    <div class="detail-header__actions"><button class="button" type="button">[ban]<span>Revoke</span></button></div>
  </div>
</header>

<dl class="meta-list">
  <div class="meta-list__item"><dt class="meta-list__term">Status</dt><dd class="meta-list__value"><span class="status status--active">Active</span></dd></div>
  <div class="meta-list__item"><dt class="meta-list__term">Stage in Odoo</dt><dd class="meta-list__value">In Bearbeitung</dd></div>
</dl>

<section class="section" aria-labelledby="h-message">
  <div class="panel" data-theme="muted">
    <div class="composer__header"><h2 class="section__heading" id="h-message">Customer message</h2></div>
    <div class="composer">
      <div class="composer__columns">[Feld] [Feld]</div>
      <div class="composer__group">
        <div class="composer__toolbar"><button class="button button--small button--ghost" type="button" data-tooltip="Reload … from Odoo">[refresh-cw]<span>Reload</span></button></div>
        <div class="composer__columns">[Feld] [Feld]</div>
      </div>
      <div class="composer__group">[Feld mit Segment-Auswahl]</div>
      <div class="action-bar">
        <button class="button button--primary" type="button">[send]<span>Send …</span></button>
        <button class="button" type="button" disabled>Save</button>
        <span class="action-bar__note">Unsaved changes</span>
        <span class="action-bar__spacer"></span>
        <button class="button button--ghost" type="button">[trash-2]<span>Discard</span></button>
      </div>
    </div>
  </div>
</section>

<section class="section" aria-label="Log">
  <details class="collapsible" data-theme="muted">… <table class="data-table">…</table> …</details>
</section>
```

- `.composer__group` beginnt mit einer dezenten Trennlinie; damit werden Teilbereiche eines
  Formulars getrennt.
- `.action-bar` bleibt auf dem Desktop beim Scrollen unten im Panel sichtbar (sticky).
- `.meta-list`: nur die wirklich nötigen Fakten (hier Status, Phase, letzte Aktivität).
- Beispiel Ticket Forge: Panels „Feedback from Claude“, „Ticket“ (Titel, Beschreibung mit
  Edit/Preview, darunter „Show original“, interne Beschreibung) und „Transfer to Odoo“ (Ziel,
  Optionen, Aktionsleiste).

### 3.3 Dialog

```html
<dialog class="dialog" data-theme="default" aria-labelledby="send-title">
  <form class="dialog__form" method="dialog">
    <header class="dialog__header">
      <h2 class="dialog__title" id="send-title">Send the message to the customer?</h2>
      <button class="button button--ghost button--icon dialog__close" value="cancel" formnovalidate aria-label="Close" data-tooltip="Close" data-tooltip-position="left">[x]</button>
    </header>
    <div class="dialog__body" data-theme="muted">
      <div class="dialog__main">…linke Spalte…</div>
      <div class="dialog__aside">
        <div class="dialog__toolbar"><button class="button button--small button--ghost" type="button">[refresh-cw]<span>Reload</span></button></div>
        <div class="field">…</div>
      </div>
      <div class="dialog__wide">…über beide Spalten, mit Trennlinie…</div>
    </div>
    <div class="dialog__error" data-theme="muted"><p class="alert alert--error" role="alert">…</p></div>
    <footer class="dialog__footer" data-theme="muted">
      <div class="dialog__footer-start">[optional: Vor/Zurück]</div>
      <button class="button button--primary" type="button">[send]<span>Send</span></button>
    </footer>
  </form>
</dialog>
```

- Schließen oben rechts, kein „Cancel“. Hauptaktion im Footer rechts.
- `.dialog__body--single`: eine Spalte (Formulare wie „New requirement“, Listen).
- `.dialog__footer-start`: Elemente links im Footer, z. B. Vor/Zurück in einer Detailansicht.
- Footer und Fehlerbereich mit demselben Theme wie der Inhalt (`data-theme="muted"`).
- Kurze Rückfrage („Archive this page?“): `.dialog.dialog--small`, nur Header (mit Schließen) und
  Footer mit der Bestätigung, Untertitel `.dialog__subtitle` erlaubt.
- Mobil: Dialog bildschirmfüllend, kleine Dialoge unten. Verschieben nur auf dem Desktop.
- Rückmeldung nach Aktionen: Toast (siehe 4.13), keine Seite neu laden.
- Verhalten (Schließen ohne Formular-Absenden, Verschieben): siehe 6.

---

## 4. Komponenten

### 4.1 Button `.button`
Varianten: Default (grau), `--primary`, `--ghost`, `--danger` (nur Bestätigungsschritt).
Formen: Text, Icon + `<span>`Text, nur Icon (`--icon` + `aria-label` + `data-tooltip`). Größe: `--small`.
Deaktiviert: `disabled`. Während einer Aktion: Icon durch `[loader-circle]` mit `icon--spin` ersetzen
und alle Buttons der Zeile deaktivieren. Links als Button: `<a class="button">`.

### 4.2 Indicator `.indicator`
Zähler in Navigation, Tabs, Abschnitts- und Collapsible-Überschriften. `--primary`, wenn der Wert
> 0 ist und auf die Nutzerin/den Nutzer wartet. In der Navigation zusätzlich `navigation__count`.
Nicht in Buttons.

### 4.3 Ticket-Zelle `.ticket`
Spalte 1 Badge, Spalte 2 bündig untereinander: Titel → Nummer | Projekt → Aktivität → Meta.

```html
<div class="ticket">
  <span class="ticket__type"><span class="ticket-badge">[life-buoy]HD<span class="visually-hidden"> (Helpdesk ticket)</span></span></span>
  <div class="ticket__line"><a class="ticket__title" href="/ticket-access/1">Testeintrag CP</a></div>
  <div class="ticket__context">
    <a class="ticket__number" href="https://odoo…/5218" target="_blank" rel="noopener" aria-label="Open HD 5218 in Odoo (new tab)">5218[external-link]</a>
    <span class="ticket__project">Support · datamints intern</span>
  </div>
  <div class="ticket__activity"><span class="live" role="img" aria-label="Active right now"></span>Last call <time datetime="…" data-tooltip="03.12.2026, 18:20">4 min ago</time> · granted <time …>30 min ago</time></div>
  <div class="ticket__meta"><span class="ticket__meta-item"><span class="tag tag--quiet">[rotate-ccw]Asked again, revoked earlier</span></span></div>
</div>
```

- Titel = interner Link (Detailseite), Nummer = externer Link (Odoo, neuer Tab, Icon). Beide
  werden bei Hover/Fokus orange.
- Ohne Badge (z. B. mehrdeutige Anfrage, Team oder Projekt) einfach `.ticket__type` weglassen.
- Große Variante im Seitenkopf: `.ticket--large`, Titel als `<h1 class="ticket__title">`.
- Ticket-Typen: HD = Helpdesk-Ticket, Icon `life-buoy`; PR = Projekt-Aufgabe, Icon `folder`.

### 4.4 Badge und Tag
- `.ticket-badge`: Typ eines Odoo-Datensatzes (Icon + Kürzel).
- `.tag`: kurze Zusatzinfo. `--quiet` (Standard für Hinweise), `--primary` nur in Ausnahmen.
  In einem `.field__label` werden Tags nicht in Großbuchstaben gesetzt.
- `.status` mit `--pending` (orangener Punkt), `--active` (gefüllter Punkt), `--revoked` (Ring).
  Nur auf Detailseiten, nicht in Listen.

### 4.5 Tabs `.toolbar` > `.tabs`
Inhaltsbreit, linksbündig, ohne Scrollbar. Aktiver Tab unterstrichen in Primary, Zähler als Indicator.

### 4.6 Aufklappbarer Abschnitt `.collapsible`
`<details class="collapsible" data-theme="muted">`, Überschrift so groß wie `.list-section__heading`,
Inhalt in `.collapsible__content`. Kein Erklärsatz.

### 4.7 Auswahlkarte `.choice-group` > `.choice`
Für eine Auswahl aus wenigen Datensätzen (z. B. mehrdeutige Ticketnummer). Auswahl = 2px Rahmen
in Primary, Hover = Rahmen in `--theme-neutral`.

```html
<div class="choice-group" role="radiogroup" aria-label="Choose the ticket for O-5008">
  <label class="choice"><input class="choice__input" type="radio" name="choice-9" value="0"><span class="choice__body">[Ticket-Zelle ohne Link im Titel]</span></label>
</div>
```

### 4.8 Segment-Auswahl `.segmented`
Genau eine Option aktiv. Einzelne weiße Kacheln, aktive mit Primary-Rahmen. Keine Icons,
keine Zusätze wie „suggested“ oder „unchanged“; ein Vorschlag ist nur vorausgewählt.
`.segmented--small` für kompakte Umschalter neben einem Label (z. B. Edit / Preview,
Assigned to me / All open).

```html
<div class="segmented" role="radiogroup" aria-label="Stage after sending">
  <span class="segmented__option"><input class="segmented__input" type="radio" name="stage" id="stage-0" value="0"><label class="segmented__label" for="stage-0">In Bearbeitung</label></span>
  <span class="segmented__option"><input class="segmented__input" type="radio" name="stage" id="stage-1" value="1" checked><label class="segmented__label" for="stage-1">Zur Abnahme (90 %)</label></span>
</div>
```

### 4.9 Formularfelder `.field`
Feldfläche `--theme-field` (weiß auf grau, hellgrau auf weiß), kein Rahmen. Fokus: 2px Outline
Primary ohne Abstand. Fehler: Rahmen in Error plus `.field__error` (kleiner roter Text auf
hellrotem Grund, ohne Icon). Hinweis `.field__hint` unter dem Label, nur wenn nötig.

```html
<div class="field">
  <label class="field__label" for="ticket-no">Ticket number</label>
  <span class="field__hint" id="ticket-no-hint">For example O-8797</span>
  <input class="input" id="ticket-no" aria-describedby="ticket-no-hint">
</div>

<!-- Label mit Werkzeugen rechts, Schalter unter dem Feld -->
<div class="field">
  <div class="field__header">
    <div class="field__label"><label for="description">Description</label></div>
    <div class="field__tools">[.segmented.segmented--small Edit / Preview]</div>
  </div>
  <textarea class="textarea" id="description"></textarea>
  <label class="checkbox-field field__toggle"><input class="checkbox" type="checkbox" aria-controls="original" aria-expanded="true" checked> Show original</label>
  <div class="email-preview email-preview--compact" id="original" tabindex="0" aria-label="Original"><div class="email-preview__body email-preview__body--plain">…</div></div>
</div>

<!-- Mehrere kurze Felder nebeneinander -->
<div class="field-row">
  <div class="field"><label class="field__label" for="start">Start</label><input class="input" id="start"></div>
  <div class="field"><label class="field__label" for="end">End</label><input class="input" id="end"></div>
  <div class="field"><span class="field__label">Time</span><span class="field__value">01:00</span></div>
</div>

<div class="field">
  <label class="field__label" for="project">Project</label>
  <span class="select-field"><select class="select" id="project">…</select>[chevron-down, Klasse select-field__icon]</span>
</div>

<fieldset class="field">
  <legend class="field__label">Options</legend>
  <label class="checkbox-field"><input class="checkbox" type="checkbox"> Include original as „Anforderung durch Kunden“</label>
</fieldset>
```

- `.textarea` wächst mit dem Inhalt; `.textarea--compact` ohne Mindesthöhe (auch mobil).
- `.input` und `.select` sind gleich hoch (45px).
- `.field__value`: nur lesbarer Wert in Feldhöhe (z. B. berechnete Dauer).
- `.field--narrow`: schmales Feld (Nummer, Datum).
- Gruppen von Optionen in `<fieldset class="field">` mit `<legend class="field__label">`.

### 4.10 Listen aus Odoo
- `.file-list` > `.file`: Checkbox, Dateiname als `<label>` der Checkbox (kein Download-Link),
  Größe, Datum. Nur lesend: `.file--readonly`. Fehlt im Ticket: `.file--missing`.
- `.recipient-list` > `.recipient`: `__name`, `__email`, `__note` (z. B. „· Odoo inbox only“).
- `.email-preview` > `.email-preview__body`: Vorschau ohne Kopfzeile; bei Formatfehlern
  `.email-preview__errors` mit `.field__error`. Auch für Markdown-Vorschau (Überschriften,
  Checklisten) und Rohtext (`.email-preview__body--plain`, Zeilenumbrüche bleiben).
- Laden: `<p class="loading">[loader-circle icon--spin]Loading attachments …</p>`.

### 4.11 Meta-Liste `.meta-list`
Fakten eines Datensatzes in einer Zeile, Labels in Kapitälchen, Werte darunter, getrennt durch
Linien. Mobil zweispaltig. Auch als Tageszusammenfassung (Timesheet: Booked, Time, Reviewed, In Odoo).

### 4.12 Datentabelle `.data-table`
Nur lesend. Zebra-Zeilen statt Linien (im grauen Bereich weiß). Technische Namen als `<code>`,
Ergebnis mit `.result` / `.result--failed`, Fehlertext mit `.data-table__error`, breiteste Spalte
`.data-table__wide`. Mobil werden Zeilen zu Karten (`data-label` an jeder Zelle).
Für bearbeitbare Tabellen: Modul `.time-sheet` (5.2).

### 4.13 Rückmeldungen
- `.alert.alert--error` (mit Icon, Hintergrund): fehlgeschlagene Aktion, direkt unter der Aktion
  bzw. an der betroffenen Zeile, `role="alert"`, z. B. „Odoo did not respond. Nothing was changed.
  Try again in a moment.“
- `.alert.alert--warning`: Warnung, die nichts blockiert (z. B. Anhänge > 3 MB).
- `.notice`: Hinweisleiste über einer Liste (z. B. Benachrichtigungen aktivieren, archivierte Seite
  mit „Restore“).
- `.toast` in `.toast-region` (unten mittig, `data-theme="dark"`, verschwindet nach ca. 4 s):
  Bestätigung nach einer Aktion, auch als Ergebnis von Sammelaktionen („7 transferred“, darunter
  „1 skipped (No ticket), 1 failed“).
  Mit Aktion („Undo“) bleibt er 7 s:
  ```html
  <div class="toast" data-theme="dark">[circle-check]<div class="toast__body"><span class="toast__title">„AUKOM excel file request“ archived</span></div><button class="toast__action" type="button">Undo</button></div>
  ```
- `.live`: pulsierender Punkt für „gerade aktiv“ (letzte 5 Minuten).
- `.empty-state`: Leerzustand mit Icon und einem Satz.

### 4.14 Tooltip `[data-tooltip]`
Ersetzt das `title`-Attribut überall. Für Icon-Buttons, abgekürzte Texte, Zeitangaben (absolut im
Tooltip, relativ im Text) und Status-Icons. Dunkles Kästchen in `--font-size-xsmall`, erscheint
nach kurzer Verzögerung bei Hover und Tastatur-Fokus, höchstens 16rem breit.

```html
<button class="button button--small button--icon" type="button" data-tooltip="Revoke access" data-tooltip-align="end" aria-label="Revoke access to helpdesk ticket 5218">[ban]</button>
<span class="ticket-badge" data-tooltip="Helpdesk ticket">[life-buoy]HD</span>
<time datetime="2026-12-03T18:20" data-tooltip="03.12.2026, 18:20">4 min ago</time>
<button class="… dialog__close" aria-label="Close" data-tooltip="Close" data-tooltip-position="left">[x]</button>
```

- Position: Standard oberhalb, mittig. `data-tooltip-position="right"` neben Elementen am linken
  Rand (Icon-Leiste), `"bottom"` am oberen Rand eines scrollenden Bereichs (z. B. Dialog-Inhalt),
  `"left"` neben Elementen oben rechts (Schließen-Button im Dialog).
- `data-tooltip-align="end"` für Elemente am rechten Rand (Aktionen in Zeilen, Reload),
  `"start"` für Elemente am linken Rand, damit der Tooltip nicht aus dem Bild ragt.
- Der Tooltip ist nur visuell. Icon-Buttons brauchen weiterhin `aria-label`.
- Nicht in Containern mit `overflow: hidden` verwenden (wird abgeschnitten). Nicht auf `input`
  oder `textarea` (kein `::after` möglich).
- Deaktivierte Buttons dürfen einen Tooltip mit dem Grund haben („Choose a ticket first“).
- `.app__main` hat `overflow-x: clip`, damit unsichtbare Tooltips am rechten Rand kein seitliches
  Scrollen erzeugen.

### 4.15 Button-Gruppe `.button-group`
Split-Button: Aktion plus Optionen, nur Default-Buttons.

```html
<div class="button-group">
  <button class="button" type="button">[plus]<span>New</span></button>
  <div class="menu-anchor">
    <button class="button button--icon" type="button" aria-haspopup="dialog" aria-controls="new-menu" aria-expanded="false" aria-label="New page for a date" data-tooltip="New page for a date" data-tooltip-align="end">[chevron-down]</button>
    <form class="popover" id="new-menu" data-theme="muted" hidden>…</form>
  </div>
</div>
```

### 4.16 Menü `.menu` und Popover `.popover`
Schwebende Fläche im Theme `muted`, ohne Schatten und Rahmen. Menüeinträge werden beim Überfahren
weiß. Popover enthalten ein kleines Formular (z. B. Datum für eine neue Seite, interne Notiz).

```html
<div class="menu-anchor">
  <button class="date-pager__current" type="button" aria-haspopup="menu" aria-controls="page-menu" aria-expanded="false">…</button>
  <div class="menu menu--start" id="page-menu" data-theme="muted" role="menu" hidden>
    <button class="menu__item" type="button" role="menuitem" aria-current="true">[check]Tue 01.12.2026<span class="menu__item-meta">09:30 h</span></button>
    <div class="menu__separator"></div>
    <button class="menu__item" type="button" role="menuitem">[archive-restore]Archived pages</button>
  </div>
</div>

<div class="popover popover--fixed" id="note" data-theme="muted" role="dialog" aria-labelledby="note-label" hidden>
  <div class="field"><label class="field__label" id="note-label" for="note-text">Internal booking text</label><textarea class="textarea textarea--compact" id="note-text" rows="3"></textarea></div>
  <div class="popover__footer"><button class="button button--small" type="button">Done</button></div>
</div>
```

- `.menu--start`: linksbündig am Trigger. `.popover--fixed`: frei positioniert (z. B. an einer
  Tabellenzeile).
- Öffnen, Schließen und Tastatur: siehe 6.

### 4.17 Ticket-Auswahlfeld `.ticket-select`
Feld, das einen Odoo-Datensatz zeigt und den Ticket-Picker öffnet. Daneben der Link nach Odoo.

```html
<div class="field">
  <span class="field__label" id="ticket-label">Ticket</span>
  <div class="ticket-select-field">
    <button class="ticket-select" type="button" id="ticket" aria-labelledby="ticket-label ticket">
      <span class="ticket-select__line">[.ticket-badge PR]<span class="ticket-select__number">4479</span><span class="ticket-select__title">Metaarbeit Christian Pschorr</span></span>
      <span class="ticket-select__context">datamints - INTERN</span>
    </button>
    <a class="button button--icon" href="https://odoo…" target="_blank" rel="noopener" aria-label="Open PR 4479 in Odoo (new tab)" data-tooltip="Open in Odoo" data-tooltip-align="end">[external-link]</a>
  </div>
</div>
```

- Team oder Projekt statt Ticket: `.tag.tag--quiet` („Helpdesk team“, „Project“) statt Badge,
  Kunde als `__context`.
- Leer: `<span class="ticket-select__placeholder">Choose a ticket</span>`.
- `--cell`: randlos in Tabellenzellen; Zeile 1 Badge + Nummer, Zeile 2 Titel klein und grau;
  der vollständige Titel steht im Tooltip.

### 4.18 Ticket-Picker `.picker` mit `.option-list`
Dialog zur Ticketwahl, gemeinsam für alle Bereiche. Links die Navigation (`.navigation`
wiederverwendet), rechts Überschrift, Suche, Umschalter und Liste. Nur die Liste scrollt.

```html
<dialog class="dialog" data-theme="default" aria-labelledby="picker-title">
  <form class="dialog__form" method="dialog">
    <header class="dialog__header"><h2 class="dialog__title" id="picker-title">Ticket</h2>[.dialog__close]</header>
    <div class="picker" data-theme="muted">
      <nav class="picker__navigation" aria-label="Where to look">
        <div>
          <div class="navigation__group" id="pg-personal">Personal</div>
          <div class="navigation" role="group" aria-labelledby="pg-personal">
            <button class="navigation__item" type="button" aria-current="true">[star]<span class="navigation__label">Favorites</span><span class="indicator navigation__count">3</span></button>
            <button class="navigation__item" type="button">[history]<span class="navigation__label">Recently booked</span></button>
          </div>
        </div>
        <!-- Search: Helpdesk [life-buoy], Projects [folder] · Direct: Enter number [keyboard] -->
      </nav>
      <div class="picker__content">
        <h3 class="picker__heading">Favorites</h3>
        <input class="input" type="search" placeholder="Filter by number or title" aria-label="Filter by number or title">
        <p class="picker__group-label">Pinned</p>
        <ul class="option-list">
          <li class="option option--current">
            <button class="option__button" type="button" aria-current="true">[.ticket ohne Links: Badge, Titel, Nummer | Projekt]</button>
            <span class="option__state">Abgeschlossen</span>
            <button class="button button--small button--icon button--ghost" type="button" aria-pressed="true" aria-label="Favorite PR 4479" data-tooltip="Remove from favorites" data-tooltip-align="end">[star, icon--filled]</button>
            <a class="button button--small button--icon button--ghost" href="…" aria-label="Open PR 4479 in Odoo (new tab)" data-tooltip="Open in Odoo" data-tooltip-align="end">[external-link]</a>
          </li>
        </ul>
      </div>
    </div>
    <footer class="dialog__footer" data-theme="muted"><button class="button button--ghost" type="button">[x]<span>Remove ticket</span></button></footer>
  </form>
</dialog>
```

- Beim Öffnen liegt der Fokus in der Suche. Das aktuelle Ticket: `.option--current` (dunkler
  Rahmen), Hover: Rahmen in `--theme-neutral`.
- Teams und Projekte als `.option` mit Titel und Kunde darunter (`.ticket__context`), Pin-Button
  statt Stern. Gruppen „Pinned“ und „Recently used“ mit `.picker__group-label`; ab 2 Zeichen
  Suche in Odoo (mit `.loading`).
- Footer nur, wenn es „Remove ticket“ gibt.
- Modus „Team oder Projekt“ (neues Ticket in Ticket Forge): nur Helpdesk und Projects in der
  Navigation, Auswahl der Gruppe schließt den Dialog.
- Mobil: Navigation als waagerechte Leiste über der Liste.

---

## 5. Module (bereichsbezogen)

Bausteine, die nur in einem Bereich vorkommen. Gleiche Regeln wie Komponenten; in
`components.scss` im Abschnitt „MODULE“.

### 5.1 Datum-Blätterer `.date-pager` (Timesheet)
Das Datum ist der Seitentitel. Links neuere Seite, rechts ältere Seite; am Rand deaktiviert.
Ein Klick auf das Datum öffnet die Liste aller Seiten (`.menu`).

```html
<div class="page-header__text">
  <div class="date-pager">
    <button class="button button--ghost button--icon" type="button" aria-label="Newer page" data-tooltip="Newer page" disabled>[chevron-left]</button>
    <div class="menu-anchor">
      <h1 class="page-header__title"><span class="visually-hidden">Timesheet, </span><button class="date-pager__current" type="button" aria-haspopup="menu" aria-controls="page-menu" aria-expanded="false"><span class="date-pager__weekday">Tue</span><time datetime="2026-12-01">01.12.2026</time>[chevron-down]</button></h1>
      <div class="menu menu--start" id="page-menu" data-theme="muted" role="menu" hidden>…</div>
    </div>
    <button class="button button--ghost button--icon" type="button" aria-label="Older page" data-tooltip="Older page">[chevron-right]</button>
    <span class="tag tag--quiet">Today</span>
  </div>
</div>
```

### 5.2 Zeiterfassungs-Raster `.time-sheet` (Timesheet)
Bearbeitbare Tabelle, die sich wie Zellen anfühlt. Im grauen Panel; jede Zeile ist eine weiße
Karte. Zellen werden erst beim Überfahren und Fokus zum Feld.

```html
<div class="list-section__panel" data-theme="muted">
  <div class="time-sheet" role="table" aria-label="Bookings of Tue 01.12.2026">
    <div class="time-sheet__head" role="row">
      <span role="columnheader" class="time-sheet__cell--select"><input type="checkbox" class="checkbox" aria-label="Select all rows"></span>
      <span role="columnheader">Start</span><span role="columnheader">End</span><span role="columnheader">Time</span>
      <span role="columnheader">Ticket</span><span role="columnheader">Booking text</span>
      <span role="columnheader"><span class="visually-hidden">Status</span></span><span role="columnheader"><span class="visually-hidden">Actions</span></span>
    </div>
    <div class="time-sheet__row time-sheet__row--selected" role="row">
      <span class="time-sheet__cell time-sheet__cell--select" role="cell"><input type="checkbox" class="checkbox" aria-label="Select row 1" checked></span>
      <span class="time-sheet__cell time-sheet__cell--start" role="cell"><input class="time-sheet__input" value="08:00" inputmode="numeric" aria-label="Start time, row 1"></span>
      <span class="time-sheet__cell time-sheet__cell--end" role="cell"><input class="time-sheet__input" value="09:00" inputmode="numeric" aria-label="End time, row 1"></span>
      <span class="time-sheet__cell time-sheet__cell--duration" role="cell">01:00</span>
      <span class="time-sheet__cell time-sheet__cell--ticket" role="cell">[.ticket-select.ticket-select--cell] <a class="ticket__number time-sheet__action" href="…" aria-label="Open PR 4479 in Odoo (new tab)" data-tooltip="Open in Odoo">[external-link]</a></span>
      <span class="time-sheet__cell time-sheet__cell--text" role="cell"><textarea class="time-sheet__input" rows="1" aria-label="Booking text, row 1">…</textarea></span>
      <span class="time-sheet__cell time-sheet__cell--status" role="cell"><span class="entry-status" tabindex="0" role="img" aria-label="Status, row 1: Transferred" data-tooltip="Transferred: In Odoo, unchanged since" data-tooltip-align="end">[circle-check]</span></span>
      <span class="time-sheet__cell time-sheet__cell--actions" role="cell">
        <button class="button button--small button--icon button--ghost time-sheet__action" type="button" aria-label="Internal booking text, row 1: empty" data-tooltip="Internal booking text" data-tooltip-align="end">[message-square]</button>
        <button class="button button--small button--icon button--ghost time-sheet__action" type="button" aria-label="Details of row 1" data-tooltip="Details" data-tooltip-align="end">[maximize]</button>
        <button class="button button--small button--icon button--ghost time-sheet__action" type="button" aria-label="Delete row 1" data-tooltip="Delete row" data-tooltip-align="end">[trash-2]</button>
      </span>
      <!-- Fehler der letzten Übertragung über die volle Breite -->
      <p class="alert alert--error">[circle-alert]<span>Transfer failed: …</span></p>
    </div>
    <div class="time-sheet__total" role="row"><span role="cell"></span><span role="cell">08:00</span><span role="cell">18:00</span><span role="cell"><strong>09:30</strong></span><span role="cell" class="time-sheet__total-label">Total, breaks not counted</span></div>
  </div>
  <div class="time-sheet__footer"><button class="button button--small button--ghost" type="button">[plus]<span>Add rows</span></button></div>
  <div class="action-bar">
    <button class="button button--primary" type="button">[upload]<span>Transfer to Odoo</span></button>
    <button class="button" type="button">[sparkles]<span>Review texts</span></button>
    <span class="action-bar__note" role="status">3 selected</span>
    <span class="action-bar__spacer"></span>
    <button class="button button--ghost" type="button">[x]<span>Clear selection</span></button>
  </div>
</div>
```

- Markierte Zeile: `--selected` (2px Primary). Leere Zeilen: `--empty` (ohne Checkbox).
  Nach einer Änderung: `--flash`.
- Der Buchungstext füllt immer die ganze Zeilenhöhe. Start, End, Dauer, Checkbox und Status
  stehen auf der ersten Textzeile.
- Zeilenaktionen (Ghost) erscheinen beim Überfahren oder Fokus der Zeile; eine vorhandene Notiz
  bleibt sichtbar (`.time-sheet__action--keep`, Icon `message-square-text`). Löschen gefüllter
  Zeilen mit Inline-Bestätigung „Delete?“ und Toast mit „Undo“.
- Status `.entry-status`: `circle-dashed` Open, `sparkles` AI reviewed, `circle-check` Transferred,
  `refresh-ccw` Changed, `circle-alert` Error (`--error`, einzige Farbe).
- Fortschritt von Sammelaktionen im Button (`loader-circle`) und in `.action-bar__note`
  („Reviewing 2 of 5 …“), Ergebnis als Toast.
- Mobil: jede Zeile als Karte mit vier Zeilen (Zeiten und Status, Ticket, Text, Aktionen).

---

## 6. Verhalten (JavaScript)

**Menü und Popover:** Trigger mit `aria-haspopup`, `aria-controls` und `aria-expanded`. Klick öffnet
und setzt den Fokus auf den aktuellen bzw. ersten Eintrag; Pfeiltasten bewegen den Fokus im Menü;
Esc und Klick außerhalb schließen und geben den Fokus an den Trigger zurück. Popover ohne Trigger
(z. B. die interne Notiz an einer Tabellenzeile) öffnet und schließt ihr eigenes Skript; die
allgemeine Logik darf sie nicht schließen.

**Dialoge schließen ohne Formular-Absenden:** In Vorschau-Rahmen (`sandbox` ohne `allow-forms`)
wird jedes Absenden blockiert, auch `method="dialog"`. Dann schließen weder Schließen-Button noch
Bestätigen den Dialog. Darum: Absende-Klicks abfangen.

```js
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.type !== 'submit' || !b.form) return;
  e.preventDefault();
  const dialog = b.closest('dialog');
  if (b.form.getAttribute('method') === 'dialog' && b.hasAttribute('value') && dialog) { dialog.close(b.value); return; }
  b.form.dispatchEvent(new CustomEvent('formsubmit', { bubbles: true, detail: { submitter: b } }));
});
```

Formulare hören auf `formsubmit` statt `submit`. Enter in einem Feld löst denselben Klick aus.

**Dialoge verschieben (Desktop):** `pointerdown` auf `.dialog__header` (nicht auf Buttons, Links,
Feldern), Verschiebung als `translate` am Dialog, begrenzt auf das Fenster. `.dialog__header--dragging`
während des Ziehens. Beim Schließen `translate` zurücksetzen.

**Navigation in Prototypen:** Routen intern halten und den Verlauf nur nutzen, wenn er erlaubt ist
(`history.pushState` in `try`). In Vorschau-Rahmen kann das Ändern des Hash blockiert sein.

---

## 7. Texte und Formate

- Englisch, Satzanfang groß, kurz. Buttons als Verb („Grant“, „Send …“ mit Auslassungspunkten,
  wenn ein Dialog folgt).
- Zeiten in Listen relativ („4 min ago“, „yesterday“), absolut im `data-tooltip` des `<time>`.
  Absolute Angaben: „Today, 18:20“, „Yesterday, 12:26“, sonst „03.12.2026, 18:20“.
- Datum als Seitentitel: „Tue 01.12.2026“. Dauer: „01:30“, Summe „09:30 h“.
- Größen: „412 KB“, „4.4 MB“.

## 8. Checkliste für einen neuen Screen

1. App-Rahmen aus 2. übernehmen, aktiven Navigationspunkt setzen.
2. Seitenmuster wählen (Liste, Detail, Dialog) und Markup aus 3. verwenden.
3. Nur Klassen aus `components.scss`. Fehlt etwas: neue Komponente nach BEM, nur `--theme-*`
   und Tokens, in `components.scss` und hier ergänzen (bereichsbezogen unter „Module“).
4. Texte kürzen: keine Erklärsätze, keine Sichtbarkeits-Hinweise, Nebeninfos klein und grau.
5. Lade-, Leer- und Fehlerzustände für alles, was aus Odoo kommt.
6. Dialoge: Schließen oben rechts, Footer im Theme des Inhalts, Schließen ohne Formular-Absenden.
7. Bei 375px und 1200px prüfen, ohne seitliches Scrollen; einmal in einem Rahmen mit
   `sandbox="allow-scripts"` testen.

## 9. Offene Punkte

- Die Palette hat nur Neutral und Orange: HD/PR werden nur über Icon und Kürzel unterschieden,
  „gerade aktiv“ ist dunkel statt grün. Für farbige Typen oder eine Erfolgsfarbe wären neue
  Palettenfarben nötig.
- Größere Radien (z. B. Pillen-Badges) bräuchten ein neues Token, z. B. `--border-radius-large`.
- Dialoge lassen sich nur mit der Maus verschieben, nicht per Tastatur.
- Erledigt (Dezember 2026): `--theme-text-subtle` (blasses Grau der Labels) und
  `--font-line-height-compact` sind als Tokens angelegt.
