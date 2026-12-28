# CSS

## Aufbau der globalen Styles

**Problem:** Globale Angaben (Variablen, Normalisierung, HTML-Elemente) sollen
getrennt von Komponenten-Styles liegen und eine feste Rangfolge haben.

**Vorgehen:** Alle globalen Dateien liegen in `src/styles/`. `layout.tsx`
importiert nur `application.css`.

| Datei | Inhalt | Layer |
| --- | --- | --- |
| `application.css` | Einstiegspunkt, importiert alle anderen Dateien | – |
| `layers.css` | Reihenfolge der Layer | – |
| `normalize.css` | Browser-Defaults angleichen bzw. entfernen | `normalize` |
| `variables.css` | Design-Tokens und Themes als Custom Properties | `base` |
| `base.css` | Styles für HTML-Elemente, `[data-theme]` und der CSS-Tooltip | `base` |
| `layout.css` | Seitenlayout (`.page`, `.page__main`) in BEM-Schreibweise | `layout` |
| `typography.css` | Typografie-Klassen wie `.display`, `.display--layout-1` … für Überschriften | `typography` |
| `utilities.css` | Hilfsklassen wie `.visually-hidden`, dazu `[hidden]` | `utilities` |
| `src/components/*/*.module.css` | Komponenten-Styles (CSS-Module) | `components` |

Jede Datei schließt ihre Regeln selbst in ihren Layer ein:

```css
@layer base {
  body { … }
}
```

**Hinweise:**

- `layers.css` muss der **erste** Import in `application.css` bleiben. Turbopack
  setzt den Inhalt von `@import`-Dateien vor alle anderen Regeln der
  importierenden Datei — eine `@layer`-Anweisung direkt in `application.css`
  landet deshalb hinter den Layer-Blöcken und wirkt nicht.
- CSS-Variablen funktionieren nicht in Media Queries
  (`@media (min-width: var(--x))` ist ungültig).

## Rangfolge der Layer

**Problem:** Welche Regel gewinnt, wenn globale Styles und Komponenten-Styles
dasselbe Element treffen?

**Vorgehen:** Die Reihenfolge in `layers.css` entscheidet — spätere Layer
gewinnen, unabhängig von der Spezifität der Selektoren:

```
normalize  <  base  <  layout  <  typography  <  components  <  utilities  <  Module/Seiten (ohne Layer)
```

**Hinweise:**

- CSS-Module in `src/components/` schließen ihre Regeln in `@layer components { … }`
  ein. CSS-Module in `src/modules/` und `src/app/` bekommen **keinen** Layer —
  CSS ohne Layer gewinnt immer gegen alle Layer.
- Folge: Ein Modul kann Komponenten-Styles per `className` überschreiben, ohne
  den Selektor zu verschärfen. Hilfsklassen gewinnen gegen Komponenten, aber
  nicht gegen Module.
- Warum: Ohne Layer haben Komponente und Modul dieselbe Rangstufe, bei gleicher
  Spezifität gewinnt die später geladene Regel. Im Dev-Server ändert sich die
  Ladereihenfolge mit der Client-Navigation (eine Seite lädt `Button.module.css`
  erneut), ein Override kann dann plötzlich verlieren.
- Kontrolle im Build: `@layer normalize,base,layout,typography,components,utilities;`
  muss in der CSS-Datei unter `.next/static/chunks/` vor dem ersten `@layer …{`
  stehen, und dieser globale Chunk muss im HTML vor den Komponenten-Chunks
  geladen werden.

## Themes

**Problem:** Ein Bereich soll grau hinterlegt oder dunkel sein, und alle
Komponenten darin sollen ihre Farben passend dazu wählen.

**Vorgehen:** Das Attribut `data-theme` setzen. Alles darin übernimmt die
`--theme-*`-Variablen aus `variables.css`, `base.css` setzt Hintergrund und
Textfarbe:

```tsx
<div data-theme="muted">…</div>
```

**Hinweise:**

- Verfügbar: `default` (weiß, gilt ohne Attribut), `muted` (grau, Karten und
  Felder werden weiß), `dark`.
- Komponenten verwenden nur `--theme-*`-Farben, nie die Palette
  (`--color-*`) direkt. Bedeutung der Variablen: `docs/design/styleguide.md`.
- Popups aus Portals hängen am Ende von `<body>`, also außerhalb jedes
  Bereichs mit `data-theme`. Sie setzen ihr Theme deshalb selbst (Menü und
  Popover `muted`, Dialog `default`, Toast `dark`).

## Tooltip

**Problem:** Ein Icon-Button oder eine Zeitangabe braucht einen kurzen
erklärenden Text beim Überfahren oder Fokussieren.

**Vorgehen:** `data-tooltip` statt `title` setzen. Die Regeln stehen in
`base.css` und funktionieren ohne `"use client"`:

```tsx
<button aria-label="Close" data-tooltip="Close" data-tooltip-position="left">…</button>
```

**Hinweise:**

- Position: Standard oben mittig, `data-tooltip-position="right|bottom|left"`,
  am Rand zusätzlich `data-tooltip-align="start|end"`.
- Der Tooltip ist nur sichtbar, nicht vorgelesen: Icon-Buttons brauchen
  weiterhin `aria-label`.
- Liegt im Layer `base`, **nicht** in `utilities`: `[data-tooltip] { position:
  relative; }` würde dort jede Komponente überstimmen, die das Element selbst
  positioniert (z. B. den Schließen-Button im Dialog mit `position: absolute`).
- Funktioniert nicht auf `input`/`textarea` (kein `::after`) und wird in
  Containern mit `overflow: hidden` abgeschnitten. Dort den Base-UI-Wrapper
  `Tooltip` aus `src/components/` verwenden.

## Elemente mit `hidden` ausblenden

**Problem:** Ein Element mit eigenem `display` (z. B. `display: flex` aus
einem CSS-Modul) bleibt trotz `hidden`-Attribut sichtbar.

**Vorgehen:** Nichts tun: `utilities.css` setzt `[hidden] { display: none
!important; }`, das gewinnt gegen alle Layer und Module.

**Hinweise:**

- Wer ein Element mit `hidden` doch zeigen will, entfernt das Attribut statt
  `display` zu überschreiben.

## Schrift über `next/font`

**Problem:** Die Schrift soll ohne Anfrage an Google geladen werden, weder zur
Laufzeit noch beim Bauen, und nur in den Schnitten, die das Design braucht.

**Vorgehen:** `src/app/layout.tsx` lädt DM Sans über `next/font/local` aus
`src/app/fonts/`. Die Variable `--font-family-default` wird am `<html>` gesetzt
und überschreibt den Fallback-Wert aus `variables.css`.

**Hinweise:**

- Nur 400 und 500 (eine variable Datei) sowie 400 kursiv. 600 und fett werden
  nicht verwendet.
- Beide Dateien stehen in einem `localFont(...)`-Aufruf und bilden so eine
  gemeinsame Familie.
- Nicht `next/font/google`: Google liefert zeitweise Font-URLs mit `&`
  (`fonts.gstatic.com/l/font?kit=…&skey=…`). Turbopack bricht dann auf jeder
  Seite mit 500 ab („next/font/google queries have exactly one entry“).
- Die Dateien stammen aus `ofl/dmsans` in <https://github.com/google/fonts>,
  mit `fontTools` auf Latin und Latin Extended, `opsz` 14 und `wght` 400–500
  reduziert. Die Lizenz (`OFL.txt`) muss daneben liegen bleiben.

## Umwandlung gegen die Design-Referenz prüfen

**Problem:** CSS aus `docs/design/source/` soll 1:1 übernommen werden, auch
nach Stylelint-Korrekturen und der Aufteilung in Module.

**Vorgehen:** Das Vergleichsskript in `.tmp/design-compare/` (nicht in Git)
vergleicht die Deklarationen je Selektor mit
`docs/design/reference/*.compiled.css`:

```bash
ddev exec node .tmp/design-compare/compare.mjs            # Abweichungen
ddev exec node .tmp/design-compare/compare.mjs --verbose  # mit app-eigenen Tokens
```

**Hinweise:**

- `config.json` legt fest, welche Referenzregeln (Zeilenbereiche, Selektoren)
  und welche App-Dateien verglichen werden; je Phase erweitern.
- Erlaubte Abweichungen mit Grund stehen in `exceptions.json` und im Plan der
  Phase. Nicht mehr benötigte Ausnahmen meldet das Skript mit `!`.
- Ignoriert werden `@layer`-Hüllen, Anführungszeichen in Attributselektoren
  und die Schreibweise von `currentColor`. `inset` wird in `top/right/bottom/left`
  zerlegt (Stylelint fasst die Longhands zusammen).
- Node läuft nur im Container, der nur den Projektordner sieht. Deshalb liegt
  das Skript im Projekt und nicht in einem temporären Ordner des Hosts.

## Wohin gehört ein neuer Style?

**Problem:** Neue CSS-Regel — global oder CSS-Modul?

**Vorgehen:**

- Gilt für ein HTML-Element überall (`h1`, `a`, `body`) → `base.css`
- Wert, der mehrfach verwendet wird (Farbe, Abstand, Schriftgröße) → `variables.css`
- Seitenlayout, das für alle Seiten gilt (`.page`, `.page__main`) → `layout.css`
- Einzweck-Hilfsklasse ohne Bezug zu einer Komponente → `utilities.css`
- Alles, was zu einer Komponente oder einem Modul gehört → dessen CSS-Modul
  (bei Komponenten innerhalb von `@layer components`)

## Komponenten und Module anlegen

**Problem:** Einheitlicher Ort für React-Datei und zugehöriges CSS-Modul.

**Vorgehen:** Jede Komponente und jedes Modul bekommt einen eigenen Ordner:

```
src/components/Button/Button.tsx
src/components/Button/Button.module.css
src/modules/Gallery/Gallery.tsx
src/modules/Gallery/Gallery.module.css
```

```tsx
import styles from "./Button.module.css";

export function Button() {
  return <button className={styles.button}>…</button>;
}
```

**Hinweise:**

- **Komponenten** sind kleine Bausteine (Button, Icon, Badge), **Module** eigene
  Inhaltsbereiche aus Komponenten (Bildergalerie, Text-Bild).
- Native CSS-Verschachtelung ist erlaubt (`&:hover`, `&[data-open]`), ein
  Präprozessor ist nicht nötig.
- Neue Komponenten-CSS-Module beginnen mit `@layer components {`, Modul-CSS
  bleibt ohne Layer (siehe [Rangfolge der Layer](#rangfolge-der-layer)).

## Vorbereitung für Base UI

**Problem:** Base UI braucht zwei globale Regeln, damit Popups und Scroll-Lock
funktionieren.

**Vorgehen:** `.page` steht in `layout.css`, `body` in `base.css`:

- `.page { isolation: isolate; }` — `layout.tsx` umschließt alle Seiten mit
  `<div className="page">`. Der eigene Stacking-Context sorgt dafür, dass
  Popups aus Portals immer über dem Seiteninhalt liegen.
- Der Wrapper muss ein eigenes Element direkt in `<body>` sein: Portals werden
  ans Ende von `<body>` gehängt, also neben den Wrapper. `body` selbst würde die
  Portals mit isolieren, `<main>` würde Header und Footer nicht umschließen.
- `body { position: relative; }` — nötig für den Scroll-Lock in iOS Safari.

**Hinweise:**

- Base UI liefert keine Styles. Zustände werden als `data-*`-Attribute gesetzt
  und im CSS-Modul angesprochen, z. B. `.trigger[data-popup-open] { … }`.
- Aufbau eigener Komponenten um Base UI: siehe [base-ui.md](base-ui.md).

## Textfelder mit dem Inhalt wachsen lassen

**Problem:** Ein `<textarea>` soll so hoch werden, wie sein Inhalt es braucht,
ohne die Höhe per JavaScript (`scrollHeight`) zu messen.

**Vorgehen:** `field-sizing: content` im CSS-Modul setzen, die Starthöhe kommt
aus `rows`:

```css
.field--multiline {
  field-sizing: content;
  resize: none;
}
```

```tsx
<textarea rows={1} className={styles["field--multiline"]} />
```

**Hinweise:**

- Browser ohne Unterstützung zeigen das Feld mit fester Höhe (`rows`), es geht
  also nichts kaputt.
- Ohne `rows` greift die Mindesthöhe aus `normalize.css` (`min-height: 10em`).
- `resize: none`, weil ein manuell gezogenes Feld nicht mehr mitwächst.
