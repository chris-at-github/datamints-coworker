# Styleguide für den Entwurf

Gilt für alle Entwürfe dieses Projekts. Die Werte (Farben, Schriftgrößen,
Abstände, Radien) stehen in der beigefügten Datei `_root.scss`. Diese Datei
erklärt, wie sie zu verwenden sind. Bei Abweichungen gilt `_root.scss`.

## Dateien im Projekt

| Datei | Inhalt |
|---|---|
| `_root.scss` | Tokens und Themes (Ebene 1 und 2) |
| `claude/components.scss` | Fertige Komponenten, Layout und Module (Ebene 3), Stand Ticket Access, Timesheet, Ticket Forge |
| `claude/components.md` | Prinzipien, Seitenmuster, Markup und Verhalten je Komponente – **vor jedem neuen Screen lesen** |
| `styleguide.md` | Diese Regeln |

Neue Screens bauen auf `components.scss` und den Mustern in `components.md` auf. Vorhandene
Klassen wiederverwenden, nicht neu erfinden. Fehlende Komponenten nach denselben Regeln ergänzen
und in beiden Dateien nachtragen; Bausteine, die nur ein Bereich braucht, unter „Module“.

## Spielraum

- **Fest:** Farben, Schrift, Schriftgrößen, Zeilenhöhen, Abstände und Radien aus
  `_root.scss`. Keine eigenen Werte erfinden. Braucht es einen neuen Wert, wird er als Token
  angelegt.
- **Frei:** Layout, Laufweiten, Komposition, Bildsprache, Gewichtung von Flächen, Wahl der
  Themes je Bereich, neue Module und Komponenten.

## Seitenaufbau

Jede Seite besteht aus Page > Section > Modul > Komponente:

- **Page:** App-Rahmen mit Seitenleiste (Theme `muted`) und Hauptbereich (Theme `default`).
- **Section:** seitenbreiter Bereich mit Abstand, Laufweite und Theme. Eine
  Seite ist eine Folge von Sections.
- **Modul:** ein Inhaltsblock mit eigenem Layout, z. B. Liste mit Karten, Formular-Panel,
  Zeiterfassungs-Raster, Protokoll.
- **Komponente:** wiederverwendbarer Baustein innerhalb von Modulen.

Vorhandene Komponenten (Details in `components.md`): Button, Button-Gruppe, Indicator, Navigation,
Tabs, Ticket-Badge, Tag, Status, Ticket-Zelle, Listen-Abschnitt mit Kartenliste und Zeile,
aufklappbarer Abschnitt, Auswahlkarte, Segment-Auswahl, Formularfelder (Textfeld, Textarea,
Auswahl, Checkbox, Ticket-Auswahlfeld), Datei- und Empfängerliste, E-Mail-Vorschau, Meta-Liste,
Datentabelle, Dialog, Ticket-Picker, Menü, Popover, Tooltip, Alert, Hinweisleiste, Toast,
Leerzustand, Live-Indikator. Module: Datum-Blätterer und Zeiterfassungs-Raster (Timesheet).

## Variablen

| Ebene | Präfix | Inhalt |
|---|---|---|
| 1 Palette | `--color-*` | Rohwerte ohne Bedeutung |
| 2 Theme | `--theme-*` | Bedeutung (Hintergrund, Text, Fläche, Hauptaktion) |
| 3 Komponente | z. B. `--button-*` | Werte, die sich je Variante oder Zustand ändern |

- Komponenten verwenden nur `--theme-*` Farben, nie `--color-*` direkt.
- Keine festen Farbwerte, Schriftgrößen, Zeilenhöhen oder Abstände in Komponenten.

## Themes

Ein Bereich bekommt ein Theme über das Attribut `data-theme`. Alles darin
übernimmt die Farben automatisch, auch Komponenten. Ohne Attribut gilt
`default`. Verfügbar: `default` (weiß), `muted` (grau hinterlegt, Cards
und Formularfelder werden weiß), `dark` (dunkel).

```html
<section data-theme="dark">
    <h2>Überschrift</h2>
    <button class="button button--primary" type="button">Anfragen</button>
</section>
```

| Variable | Verwendung |
|---|---|
| `--theme-background` | Hintergrund des Bereichs |
| `--theme-text` | Fließtext |
| `--theme-text-important` | Überschriften, wichtige Werte |
| `--theme-text-muted` | Nebeninformationen, Beschriftungen |
| `--theme-text-subtle` | Blasses Grau für Labels in Großbuchstaben (Feld-Labels, Navigationsgruppen, Spaltenköpfe, Meta-Liste) |
| `--theme-ruler` | Trennlinien |
| `--theme-ruler-subtle` | Dezente Trennlinien (Standard für Trenner in Panels und Zellen) |
| `--theme-outline` | Fokusrahmen |
| `--theme-surface` | Cards, Panels, Dialoge |
| `--theme-neutral` | Gefüllte Flächen von Buttons, Badges, Icons; Hover-Rahmen von Auswahlkarten |
| `--theme-subtle` | Hover-Hintergrund transparenter Elemente, Icon-Kacheln |
| `--theme-field` | Fläche von Formularfeldern (hebt sich vom Hintergrund ab) |
| `--theme-border` | Rahmen und Unterstreichungen, z. B. Links; Rahmen des aktuellen Elements |
| `--theme-primary` | Hauptaktion, Auswahl, Hover von Text-Links, Fokus von Feldern |
| `--theme-primary-foreground` | Schrift und Icons auf Primary |
| `--theme-error` | Fehlermeldungen |

Zu `neutral`, `subtle`, `field`, `border` und `primary` gibt es jeweils eine Variante
`-active` für Hover, Fokus und gedrückt. Ein neues Theme setzt alle `--theme-*` Variablen und
nie die Palette.

## Typografie

Schrift und Größen stehen in `_root.scss` (DM Sans, nur die Schnitte 400 und 500). Größen sind
fluid: Mobil-Wert bis 375 px Fensterbreite, Desktop-Wert ab 1200 px. Prototypen binden die
Schrift ein (Base64), damit beide Schnitte auch in Vorschau-Rahmen ohne Netz laden.

| Variable | Verwendung |
|---|---|
| `--display-1-font-size` | Seitentitel |
| `--display-2-font-size` | Abschnittsüberschrift |
| `--display-3-font-size` | Unterüberschrift, Listen-Abschnitt |
| `--display-4-font-size` | Kleine Überschrift, Kartentitel |
| `--font-size-large` | Einleitungen, hervorgehobener Text |
| `--font-size-default` | Fließtext, Titel in Listen |
| `--font-size-small` | Hinweise, Metadaten, Tabellen, kleine Buttons |
| `--font-size-xsmall` | Badges, Tags, Indicator, Feld-Labels, Nebeninfos (Nummer, Projekt, Zeit) |
| `--font-line-height` | Fließtext, Formularfelder |
| `--font-line-height-compact` | Kompakte UI: kleine Buttons, Tags, Zusatzzeilen, Tabellenzellen, Tooltips |

- Hervorhebung immer mit `--font-weight-semibold` (500). `--font-weight-bold` (600) nicht verwenden.
- Labels (Formularfelder, Navigationsgruppen, Spaltenköpfe, Meta-Liste): Großbuchstaben,
  `--font-size-xsmall`, 500, Buchstabenabstand 0.08em, `--theme-text-subtle`.

## Abstände und Raster

- Abstände nur aus `--spacing-*`. Der Name entspricht dem Desktop-Wert, ab
  20 px wachsen sie fluid mit der Fensterbreite.
- Semantische Abstände bevorzugen, wenn sie passen: `--spacing-heading`,
  `--spacing-element`, `--spacing-block`, `--spacing-section`,
  `--spacing-grid`.
- Laufweite des Inhalts: wird hier nicht benötigt und die volle Breite soll ausgenutzt werden (wenn sinnvoll), seitlicher Abstand
  `--container-spacing-x`.
- Vertikaler Abstand von Sections: `--container-spacing-y-*`
  (`none`, `small`, `medium`, `large`, `huge`).

## Gestaltungsregeln

- Keine Schatten.
- Buttons und Container haben keinen Rahmen. Flächen werden über
  Hintergrundfarben und Themes getrennt (grauer Bereich mit weißen Karten).
- Rahmen nur als Markierung: Auswahl (2px Primary), aktuelles Element (2px `--theme-border`),
  Fehler (Error), Fokus (Outline). Formularfelder: Fokus 2px Primary ohne Abstand.
- Trennlinien sparsam und dezent (`--theme-ruler-subtle`).
- Pro Bereich höchstens eine Hauptaktion (Primary). Ausnahme: gleichartige Einträge, die
  jeweils auf die Nutzerin/den Nutzer warten (z. B. „Check draft“ je Entwurf).
- Wenig Text: keine Erklärsätze unter Überschriften, keine Beschreibung unter dem Seitentitel,
  keine Sichtbarkeits-Hinweise („Visible to the customer“). Nebeninformationen klein und grau.
  Erklärungen höchstens als Tooltip oder Feld-Hinweis.
- Zähler immer als Indicator, nie in Buttons. Nebensächliche Bereiche als aufklappbarer
  Abschnitt (zugeklappt).
- Tooltips immer mit `data-tooltip`, nie mit `title`.
- Icons aus Lucide, Farbe `currentColor`, Strichstärke 1.5.
- Buttons: normal 38px, klein 31px hoch. In Listenzeilen nur kleine Buttons. Icon-Buttons in
  Kartenlisten gefüllt, in Arbeitstabellen (Zeiterfassung) Ghost und erst beim Überfahren sichtbar.
- Umkehrbare Aktionen ohne Rückfrage, dafür Toast mit „Undo“. Inline-Bestätigung (3 s) für
  „Revoke“ und „Delete“ in Listen.
- Dialoge: Schließen-Button oben rechts statt „Cancel“, Footer im Theme des Inhalts, nur der
  Inhalt scrollt, auf dem Desktop am Kopf verschiebbar.
- Jedes interaktive Element hat einen sichtbaren Hover- und Fokus-Zustand. Text-Links werden
  bei Hover und Fokus orange.
- Mobil (unter 60rem): Seitenleiste als schmale Icon-Leiste links mit Tooltips.
- Entwürfe bei 375 px und 1200 px Fensterbreite zeigen, ohne seitliches Scrollen. Prototypen
  einmal in einem Rahmen mit `sandbox="allow-scripts"` testen (Vorschau-Bedingungen).

## Benennung

- Keine Abkürzungen: `button` statt `btn`, `background` statt `bg`.
- Größen: `xsmall`, `small`, `medium`, `default`, `large`, `huge`.
- Klassen nach BEM: Block `.card`, Element `.card__title`, Modifier
  `.card--highlight`.
- Variablen in der Reihenfolge Bereich, Eigenschaft, Zustand:
  `--button-background-active`.
