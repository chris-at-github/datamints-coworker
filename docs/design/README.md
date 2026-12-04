# Design-Übergabe: Redesign Co-Worker

Übergabe der überarbeiteten Oberfläche für **Ticket Access**, **Ticket Forge** und **Timesheet**
an die bestehende Anwendung. Stand: Dezember 2026.

## Inhalt

| Datei | Inhalt | Rolle |
| --- | --- | --- |
| `migration-notes.md` | Hinweise für die Umsetzung in dieser Anwendung | **Zuerst lesen.** Hat Vorrang bei Widersprüchen |
| `components.md` | Prinzipien, Seitenmuster, Markup und Verhalten je Komponente | Fachliche Vorlage |
| `styleguide.md` | Gestaltungsregeln, Themes, Typografie, Benennung | Fachliche Vorlage |
| `source/_root.scss` | Tokens und Themes (Original aus dem Design) | Quelle der Werte, nicht einbinden |
| `source/components.scss` | Komponenten, Layout, Module (Original aus dem Design) | Quelle der Regeln, nicht einbinden |
| `reference/root.compiled.css` | Sass-Ausgabe von `_root.scss` | Referenz für die Prüfung der Umwandlung |
| `reference/components.compiled.css` | Sass-Ausgabe von `components.scss` | Referenz für die Prüfung der Umwandlung |
| `reference/selector-analysis.md` | Selektoren über Komponentengrenzen und auf native Zustände | Arbeitsliste für die Aufteilung in CSS-Module |
| `prototypes/` | Die drei HTML-Prototypen | Visuelle Referenz und Markup-Vorlage |

## Rangfolge bei Widersprüchen

1. Regeln der Anwendung: Kurzanleitungen `css.md`, `base-ui.md`, `lint.md`, `git.md`
2. `migration-notes.md`
3. `components.md` und `styleguide.md`
4. Prototypen

Werte (Farben, Größen, Abstände, Radien) kommen immer aus `source/_root.scss`.

## Pfade in den Original-Dateien

`styleguide.md` und `components.md` stammen aus dem Design-Projekt. Dort genannte Pfade
entsprechen hier:

| Im Original | Hier |
| --- | --- |
| `_root.scss` | `source/_root.scss` |
| `claude/components.scss`, `components.scss` | `source/components.scss` |
| `claude/components.md` | `components.md` |
| „Ticket Access Entwurf.html“, `timesheet.html`, `ticket-forge.html` | `prototypes/` |

## Nach der Umsetzung

Die CSS-Module der Anwendung sind ab dann die führende Quelle. `source/` bleibt als Stand der
Übergabe erhalten und wird nicht mehr gepflegt. Neue Komponenten werden in `components.md`
nachgetragen (Markup und Regeln), die CSS-Regeln stehen nur noch im Code.
