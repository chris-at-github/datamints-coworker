# Hinweise für die Umsetzung des Redesigns

Diese Datei übersetzt das Design (`components.md`, `styleguide.md`, `source/`) in die
Architektur dieser Anwendung. Sie hat Vorrang vor `components.md` und `styleguide.md`, aber nicht
vor den Kurzanleitungen der Anwendung (`css.md`, `base-ui.md`, `lint.md`, `git.md`).

Ziel: Die neue Oberfläche sieht aus wie die Prototypen, ohne neue Darstellungsfehler. Deshalb
werden Regeln und Werte **übernommen, nicht nachempfunden**, und jede Umwandlung wird gegen eine
Referenz geprüft.

---

## 1. Grundsätze

- **Werte nicht verändern.** Farben, Größen, Abstände, Radien, Zeilenhöhen, Übergänge und
  Selektor-Logik kommen 1:1 aus `source/`. Erlaubt sind nur Änderungen, die die Architektur oder
  Stylelint verlangt (siehe 3 und 8). Jede andere Abweichung wird im Plan als Ausnahme mit Grund
  festgehalten.
- **Struktur aus `components.md` ist verbindlich**: Reihenfolge der Elemente, Wrapper, ARIA.
  Grids wie `.ticket`, `.list-row` oder `.time-sheet__row` hängen an genau dieser Struktur. Die
  Klassennamen bleiben in den CSS-Modulen gleich (`styles["button--primary"]`), im DOM sind sie
  gehasht.
- **Keine eigenen Werte, keine Inline-Styles**, keine neuen Farben. Fehlt ein Wert: als Token in
  `variables.css` anlegen, nach Rückfrage.
- **Abschnitt 6 von `components.md` (Verhalten) gilt nicht.** Dialog, Menü, Popover und Tabs
  laufen über die Base-UI-Wrapper. Die Workarounds für Vorschau-Rahmen (Formular-Absenden
  abfangen, `formsubmit`, `history.pushState` in `try`) werden nirgends übernommen.
- **Funktion und Darstellung getrennt committen.** Ein Commit ändert entweder das Aussehen oder
  das Verhalten.

---

## 2. Umwandlung SCSS → CSS

Die Anwendung hat keinen Präprozessor. Beide Quelldateien sind fast reines CSS, mit diesen
Ausnahmen:

| SCSS in `source/` | In der Anwendung |
| --- | --- |
| `@mixin theme-*` / `@include` in `_root.scss` | Ausschreiben: je Theme ein Regelblock (`:root, [data-theme="default"]`, `[data-theme="muted"]`, `[data-theme="dark"]`) |
| `//`-Kommentare (beide Dateien) | `/* … */`. Achtung: In CSS ist `//` kein Kommentar und macht die folgende Regel ungültig |
| 4 Leerzeichen | 2 Leerzeichen laut `.editorconfig` |
| Auskommentierter Dark-Mode-Block am Ende von `_root.scss` | Als Kommentar übernehmen oder weglassen, nicht aktivieren |

**Prüfung:** `reference/root.compiled.css` und `reference/components.compiled.css` sind die
Sass-Ausgabe der Originale. Nach der Umwandlung und Aufteilung muss die Summe aller neuen
CSS-Dateien (ohne `@layer`-Hüllen) dieselben Deklarationen je Selektor enthalten. Dafür ein
kleines Vergleichsskript schreiben (z. B. mit `postcss`, Deklarationen je Selektor und Media Query
normalisieren und vergleichen). Abweichungen sind nur erlaubt, wenn sie in einer
Ausnahmenliste im Plan stehen, z. B.:

- von Stylelint erzwungene Schreibweisen (`currentColor` → `currentcolor`,
  `max-width: 60rem` → `width <= 60rem`),
- Selektoren, die für CSS-Module umgebaut wurden (siehe 4),
- Regeln, die Base UI ersetzt (Positionierung von Menü und Popover, `::backdrop`, `[open]`).

Das Skript gehört nicht ins Repository, es reicht ein temporärer Ordner außerhalb von `src/`.

---

## 3. Wohin gehört was

Aufteilung nach der Kurzanleitung `css.md`:

| Teil von `source/` | Ziel | Layer |
| --- | --- | --- |
| Palette, Fonts, Spacings, Container, Radien aus `_root.scss` | `src/styles/variables.css` | `base` |
| Themes (`--theme-*` je `data-theme`) | `src/styles/variables.css` | `base` |
| `[data-theme] { background; color }` | `src/styles/base.css` | `base` |
| Base: `*`-Box-Sizing, `body`, `h1`–`h4`, `p`/`ul`/…, `fieldset`, `legend`, `a`, `code`, `:focus-visible` | `src/styles/base.css` (mit `normalize.css` abgleichen, nichts doppelt) | `base` |
| `.visually-hidden`, `[hidden] { display: none !important }` | `src/styles/utilities.css` (vorhandene Klasse abgleichen) | `utilities` |
| Tooltip `[data-tooltip]` | `src/styles/base.css`, **nicht** `utilities.css` (siehe 6) | `base` |
| `@keyframes spin`, `live`, `flash`, `toast-in` | In das CSS-Modul, das sie nutzt. `flash` nutzen Listenzeile und Zeiterfassungs-Raster: entweder in beiden Modulen oder einmal global in `base.css`. In CSS-Modulen sind Keyframe-Namen lokal | – |
| App-Rahmen `.app`, `.app__sidebar`, `.app__main`, `.brand`, `.app__navigation` | Modul `src/modules/AppShell/` (oder `layout.css`), **innerhalb** von `.page`. `.page` bleibt direktes Kind von `body` (Portals) | ohne bzw. `layout` |
| Komponenten (Button, Indicator, Navigation, Tabs, Tag, Ticket-Badge, Status, Ticket-Zelle, Listen-Abschnitt/Kartenliste/Zeile, Collapsible, Auswahlkarte, Leerzustand, Seitenkopf, Hinweis, Alert, Loading, Live, Detailkopf, Meta-Liste, Section/Panel, Felder, Segment-Auswahl, Datei- und Empfängerliste, E-Mail-Vorschau, Composer, Aktionsleiste, Datentabelle, Dialog, Toast, Button-Gruppe, Menü, Popover, Ticket-Auswahlfeld, Back-Link) | `src/components/<Name>/<Name>.module.css`, vorhandene Komponenten weiterverwenden | `components` |
| Ticket-Picker `.picker`, `.option-list` | Modul, das alle Bereiche nutzen (z. B. `src/modules/TicketPicker/`), vorhandenen Picker umbauen | ohne |
| Datum-Blätterer, Zeiterfassungs-Raster, `.entry-status` | `src/modules/Timesheet/…` | ohne |
| Mobil-Block `@media (max-width: 60rem)` und `prefers-reduced-motion` | Je Regel in das Modul der Komponente, zu der sie gehört | wie Komponente |

Hinweise:

- **Komponentenvariablen** (`--button-*`, `--list-row-columns`, `--time-sheet-columns`) bleiben
  Custom Properties. Sie wirken über Modulgrenzen hinweg, `--list-row-columns` wird auf
  `.card-list` gesetzt und in `.list-row` gelesen.
- **Nicht übernommene Tokens:** `--page-header-height`, `--page-header-offset` und
  `--container-width-default` stammen aus einem anderen Projekt und werden nicht verwendet.
  Vorher per Suche prüfen, ob die Anwendung sie nutzt.
- **Vorhandene Tokens** der Anwendung, die in `_root.scss` fehlen (z. B.
  `--transition-duration-default`), bleiben erhalten. Gleichnamige Tokens mit anderem Wert:
  Liste erstellen und mit mir klären.
- **Typografie:** `typography.css` hat eigene Klassen (`.display`, `.display--layout-1` …), das
  Design setzt `--display-*-font-size` direkt an Überschriften. Entscheidung offen (siehe 11).

---

## 4. Selektoren über Komponentengrenzen

`reference/selector-analysis.md`, Abschnitt 1, listet alle 50 Selektoren, die Klassen aus
mehreren BEM-Blöcken verbinden (z. B. `.list-row .ticket`, `.picker .navigation__item`,
`.field__label .button`, `.ticket-select-field > .button`, `.list-section__panel > .action-bar`).
In CSS-Modulen greifen sie nicht mehr. Vor der Aufteilung für **jede Zeile** eine Lösung
festlegen und im Plan dokumentieren:

| Lösung | Wann | Beispiel |
| --- | --- | --- |
| `className` aus dem Modul des Eltern-Elements | Eltern-Element passt ein Kind an | `ListRow` gibt `styles.ticket` an `Ticket` weiter |
| Variante als Prop | Gleiche Anpassung an mehreren Stellen | `<Ticket size="small">` statt `.choice .ticket`, `.option__button .ticket`, `.list-row--child .ticket` |
| Custom Property | Wert wird von außen gesetzt | wie `--list-row-columns` |
| Element-Selektor `svg` | Icons in Komponenten (`.tag .icon`, `.alert .icon`, `.toast .icon` …) | `.tag svg { … }` im Modul von `Tag` |
| Bewusst global | Nur wenn keine der anderen Lösungen passt, nach Rückfrage | – |

Auf die **Spezifität** achten: Im Original gewinnt z. B. `.list-row .ticket` (0,2,0) gegen
`.ticket` (0,1,0). Liegen beide Regeln im Layer `components`, entscheidet wieder die
Spezifität. Ein per `className` übergebenes Modul-CSS ohne Layer gewinnt immer. Ergebnis je Zeile
mit dem Vergleichsskript (2) prüfen.

---

## 5. Base UI

Die Base-UI-Wrapper aus `src/components/` verwenden, nie Base UI direkt (`base-ui.md`). Vorher
prüfen, welche Wrapper es schon gibt.

| Design | Base UI | Zu beachten |
| --- | --- | --- |
| `<dialog class="dialog">` | Dialog | `.dialog[open]` und `::backdrop` → Popup bzw. Backdrop-Teil von Base UI. Kopf und Footer stehen, nur der Inhalt scrollt. Mobil bildschirmfüllend, `.dialog--small` unten. Schließen oben rechts, kein „Cancel“. Verschieben am Kopf (nur Desktop) selbst umsetzen, Position beim Schließen zurücksetzen |
| `.menu`, `.popover` | Menu, Popover | Positionierung (`position: absolute; top: calc(100% + var(--spacing-4)); right: 0`) entfällt, stattdessen Positioner mit Abstand 4px und Ausrichtung (`.menu--start` = am Anfang). `.popover--fixed` (Notiz an einer Tabellenzeile) über Positioner am Zeilenelement |
| `.tabs` | Tabs | `[aria-selected="true"]` → Attribut von Base UI laut `*DataAttributes.d.ts` |
| `<details class="collapsible">` | Collapsible (oder natives `<details>` lassen) | `[open]` und `::-webkit-details-marker` je nach Wahl |
| `.segmented`, `.choice` | Radio Group oder natives `<input type="radio">` | `:checked` je nach Wahl |
| `.button` | Button-Wrapper | Base UI setzt `data-disabled`; `:disabled`-Regeln entsprechend prüfen (`base-ui.md`) |
| `<a class="button">` | **Kein** `render`. Eigene Link-Komponente auf `next/link` mit Button-Styles (`base-ui.md`, „Keine Links über render“) |

- `reference/selector-analysis.md`, Abschnitt 2, listet alle Selektoren auf native Zustände.
- Popups landen per Portal am Ende von `body`, also außerhalb der Bereiche mit `data-theme`.
  Jedes Popup trägt sein Theme selbst (Menü und Popover `muted`, Dialog `default`, Toast `dark`),
  wie in `components.md` vorgesehen.

---

## 6. Tooltip

Das Design nutzt ein CSS-Tooltip über `data-tooltip` und `::after`. Vorschlag: so übernehmen,
weil es in Server-Komponenten ohne `"use client"` funktioniert. Base UI Tooltip nur dort, wo ein
Tooltip in einem Container mit `overflow` abgeschnitten wird.

**Wichtig: nicht in den Layer `utilities`.** `[data-tooltip] { position: relative; }` würde dort
jede Komponente überstimmen, die das Element selbst positioniert. Beispiel: Der Schließen-Button
im Dialog hat `data-tooltip` und `position: absolute`; im Original gewinnt er über die Spezifität,
mit `utilities` würde er in den Fluss rutschen. Darum in `base` (niedriger als `components`).

---

## 7. Bestehendes CSS der Anwendung

**Modul-CSS ohne Layer gewinnt immer** (`css.md`). Vorhandene Anpassungen in `src/modules/` und
`src/app/` an Buttons, Feldern, Abständen oder Farben überdecken die neuen Komponenten-Styles,
egal wie korrekt diese sind. Je Bereich vor der Umsetzung:

1. Alle Modul-CSS-Dateien des Bereichs durchgehen.
2. Regeln entfernen, die jetzt eine Komponente oder `variables.css` regelt.
3. Was bleibt, gegen `components.md` prüfen: Ist es ein bereichsbezogenes Modul (dann bleibt es)
   oder fehlt eine Komponente (dann ergänzen)?

Weitere Stellen, an denen alte Regeln durchschlagen können: `normalize.css` (z. B.
`textarea { min-height: 10em }`), `base.css`, `typography.css`, die bisherige Komponentenseite
unter `src/app/prototype/components/`.

---

## 8. Stylelint

`source/` hält sich nicht an `stylelint-config-standard`. Zu erwarten sind u. a.:

- mehrere Deklarationen in einer Zeile (die Originale schreiben viele Regeln einzeilig),
- `media-feature-range-notation` (`(max-width: 60rem)` → `(width <= 60rem)`,
  `(min-width: 60.0625rem)` → `(width > 60rem)`),
- `value-keyword-case` (`currentColor` → `currentcolor`),
- `no-descending-specificity` nach der Aufteilung,
- veraltete Eigenschaften wie `clip: rect(…)` in `.visually-hidden` und `.navigation__label`
  (mit der vorhandenen `.visually-hidden` der Anwendung abgleichen).

Vorgehen laut `lint.md`: `ddev exec npm run lint:css:fix`, Ergebnis im Diff prüfen, Rest von Hand.
Ausnahmen nur nach Rückfrage. Was `lint:fix` umschreibt, in die Ausnahmenliste des Vergleichs (2).

---

## 9. Schrift und Icons

- **DM Sans**, nur 400 und 500 (und 400 kursiv, falls gebraucht). Vorher prüfen, wie die
  Anwendung Schriften lädt. Sonst `@fontsource/dm-sans` oder `next/font/local`. Nicht die
  Base64-Schrift aus den Prototypen.
- **Icons:** Lucide. Falls `lucide-react` noch nicht da ist, installieren. Strichstärke 1.5,
  Farbe `currentcolor`, Größe über CSS (`1.125em`), nicht über `size`. Die Basis-Regel `.icon` aus
  dem Original in eine Icon-Komponente; Anpassungen je Komponente über `svg` (siehe 4).
  Icon-Namen stehen in `components.md`.

---

## 10. Prüfen

Je Phase:

- `ddev exec npm run lint` nach jedem Schritt, `ddev exec npm run build` am Ende der Phase.
- Vergleichsskript (2) für alle umgewandelten Regeln.
- Sichtprüfung bei 375 px und 1200 px Fensterbreite gegen die Komponentenseite des jeweiligen
  Prototyps, ohne seitliches Scrollen. Für Screenshots im Container braucht Playwright Chromium
  samt Systembibliotheken (`.ddev/web-build/`). Wenn das zu aufwendig ist: Liste der Prüfpunkte
  erstellen, ich prüfe im Browser.
- Tastatur: Fokus sichtbar, Esc schließt Dialog, Menü und Popover, Fokus kehrt zum Trigger zurück.

Die Komponentenseite der Anwendung (`src/app/prototype/components/`) wird erweitert, nicht neu
angelegt. Sie zeigt je Komponente dieselbe Matrix wie die Prototypen (z. B. Button: Normal, Mit
Icon, Nur Icon × Default, Primary, Ghost, Danger × default, small, disabled).

---

## 11. Vor dem Start mit mir klären

Diese Punkte als Fragen vorlegen, nicht selbst entscheiden:

1. Tooltip: CSS-Tooltip übernehmen (Vorschlag) oder Base UI Tooltip?
2. Icons in Komponenten über `svg`-Selektor (Vorschlag) oder anders?
3. Typografie: `typography.css` behalten oder auf `--display-*` an den Überschriften umstellen?
4. Tokens mit gleichem Namen und anderem Wert in `variables.css` (Liste).
5. Collapsible und Radio-Auswahl: Base UI oder native Elemente?
6. App-Rahmen: eigenes Modul `AppShell` oder `layout.css`?
7. Screenshot-Abgleich mit Playwright im Container einrichten oder manuelle Prüfung?
8. Abweichungen zwischen dem `<style>` der Prototypen und `reference/components.compiled.css`
   (Liste): Was gilt?

---

## 12. Ablauf

Nach `git.md`: je Phase ein Feature-Branch, ein Plan unter `docs/plans/` mit Checkliste, ein
Commit je Checklisten-Schritt (Conventional Commits). Den Squash-Merge nach `main` mache ich.

**Jede Phase beginnt nur mit einem eigenen Auftrag von mir.** Nach Abschluss einer Phase
anhalten: kein neuer Branch, kein Plan und keine Änderung für die nächste Phase, auch keine
„Vorbereitung“. Die Tabelle dient nur der Orientierung.

| Phase | Branch | Inhalt | Fertig, wenn |
| --- | --- | --- | --- |
| 0 | `feature/design-foundation` | Bestandsaufnahme, Klärung (11), Tokens und Themes, Base, Tooltip, Utilities, Schrift, Icon-Komponente | Vergleich (2) für `_root.scss` und Base ohne ungeklärte Abweichung, `lint` und `build` grün |
| 1 | `feature/design-components` | Lösungen für alle 50 Selektoren (4), Komponenten-Module, Base-UI-Anpassungen, App-Rahmen, Komponentenseite | Vergleich (2) für alle Komponenten, Komponentenseite entspricht den Prototypen bei 375/1200 px |
| 2 | `feature/design-ticket-access` | Lückenanalyse, Modul-CSS aufräumen (7), Seiten umbauen | Bereich entspricht dem Prototyp, Funktionen wie vorher oder wie geplant geändert |
| 3 | `feature/design-ticket-forge` | wie 2 | wie 2 |
| 4 | `feature/design-timesheet` | wie 2, dazu Datum-Blätterer und Zeiterfassungs-Raster | wie 2 |

**Lückenanalyse je Bereich** (Phase 2–4), bevor Code entsteht: Prototyp und aktuellen Code
vergleichen und jede Änderung einer von drei Gruppen zuordnen:

- reine Darstellung,
- geänderte Funktion (z. B. Inline-Bestätigung statt Dialog, Toast mit „Undo“, verschiebbarer
  Dialog, ein Reload je Bereich statt je Liste),
- neue Daten aus Odoo oder Datenbank (Schema-Änderung → Prisma-Migration, `prisma.md`).

Vieles gibt es schon (z. B. Favoriten, angepinnte Gruppen und „Zuletzt gebucht“ im Picker, siehe
`odoo.md`). Nur echte Lücken planen. Funktionen, die im Prototyp fehlen, aber in der Anwendung
existieren, **nicht entfernen**, sondern als Frage vorlegen.

---

## 13. Block für CLAUDE.md

In Phase 0 in `CLAUDE.md` ergänzen:

```md
## Oberfläche
- Design-Grundlage: docs/design/ (README.md zuerst). Vor jeder UI-Änderung components.md lesen;
  für die Umsetzung gilt docs/design/migration-notes.md.
- Aufbau nach css.md: Tokens in src/styles/variables.css, Komponenten als CSS-Modul in
  src/components/<Name>/ mit @layer components, Module in src/modules/ ohne Layer.
  BEM-Namen aus components.md (styles["button--primary"]).
- Gerenderte Struktur und ARIA wie in components.md. Abweichungen nur, wo Base UI eigenes
  Markup erzeugt; Zustände über dessen data-*-Attribute stylen.
- components.md Abschnitt 6 (Verhalten) gilt nicht: Dialog, Menü, Popover, Tabs über die
  Base-UI-Wrapper.
- Selektoren über Komponentengrenzen nicht nachbauen: className aus dem Eltern-Modul, Variante
  als Prop oder Custom Property.
- Modul-CSS wiederholt oder überschreibt keine Styles, die eine Komponente regelt (CSS ohne Layer
  gewinnt immer).
- Keine eigenen Werte, keine Inline-Styles. Neue Werte als Token nach Rückfrage.
- Links im Button-Look über die Link-Komponente, nie über render.
- UI-Texte englisch, kurz, ohne Erklärsätze und ohne Sichtbarkeits-Hinweise.
```
