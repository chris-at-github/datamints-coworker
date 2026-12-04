# Analyse von components.scss

Automatisch erzeugt aus `reference/components.compiled.css` (Sass-Ausgabe des Originals).
Zeilen in `@media` sind gesondert markiert.

## 1. Selektoren über Komponentengrenzen

Verbinden Klassen aus mehreren BEM-Blöcken. In CSS-Modulen ist die Klasse des anderen Blocks
gehasht, der Selektor greift dann nicht mehr. Für jede Zeile eine Lösung festlegen: `className`
aus dem Eltern-Modul, Variante als Prop, Custom Property oder bewusst global (z. B. `.icon`).

Anzahl: 50

| Selektor | Blöcke | Media |
| --- | --- | --- |
| `.brand__logo .icon` | brand, icon |  |
| `.notice__text .icon` | notice, icon |  |
| `.alert .icon` | alert, icon |  |
| `.alert--warning .icon` | alert, icon |  |
| `.tag .icon` | tag, icon |  |
| `.ticket-badge .icon` | ticket-badge, icon |  |
| `.list-row .choice .ticket` | list-row, choice, ticket |  |
| `.choice .ticket` | choice, ticket |  |
| `.ticket__line > .ticket-badge` | ticket, ticket-badge |  |
| `.ticket__number .icon` | ticket, icon |  |
| `.ticket__meta-item .ticket-badge` | ticket, ticket-badge |  |
| `.list-row .ticket` | list-row, ticket |  |
| `.list-row__main > .ticket` | list-row, ticket |  |
| `.list-row--child .ticket` | list-row, ticket |  |
| `.list-row--muted .ticket__title` | list-row, ticket |  |
| `.ticket__activity .live` | ticket, live |  |
| `.field__label .button` | field, button |  |
| `.file__name .icon` | file, icon |  |
| `.collapsible .data-table tbody tr:nth-child(odd) td` | collapsible, data-table |  |
| `.data-table a .icon` | data-table, icon |  |
| `.data-table__app .icon` | data-table, icon |  |
| `.toast .icon` | toast, icon |  |
| `.collapsible .data-table tbody tr:nth-child(odd)` | collapsible, data-table | @media (max-width: 60rem) |
| `.button-group > .button:not(:last-child)` | button-group, button |  |
| `.button-group > :not(:last-child) > .button` | button-group, button |  |
| `.button-group > .button:not(:first-child)` | button-group, button |  |
| `.button-group > :not(:first-child) > .button` | button-group, button |  |
| `.ticket-select-field > .button` | ticket-select-field, button |  |
| `.picker .navigation__item` | picker, navigation |  |
| `.picker .navigation__item:hover` | picker, navigation |  |
| `.picker .navigation__item[aria-current=true]` | picker, navigation |  |
| `.picker .navigation__count` | picker, navigation |  |
| `.picker__toolbar .input` | picker, input |  |
| `.option__button .ticket` | option, ticket |  |
| `.field__label .tag` | field, tag |  |
| `.picker .navigation__item::after` | picker, navigation |  |
| `.list-section__panel > .action-bar` | list-section, action-bar |  |
| `.email-preview__body .checklist` | email-preview, checklist |  |
| `.picker__navigation .navigation__group` | picker, navigation | @media (max-width: 60rem) |
| `.picker__navigation .navigation` | picker, navigation | @media (max-width: 60rem) |
| `.picker .navigation__item` | picker, navigation | @media (max-width: 60rem) |
| `.picker .navigation__count` | picker, navigation | @media (max-width: 60rem) |
| `.picker .navigation__label` | picker, navigation | @media (max-width: 60rem) |
| `.list-section__panel > .action-bar` | list-section, action-bar | @media (max-width: 60rem) |
| `.date-pager__current .icon` | date-pager, icon |  |
| `.time-sheet__cell--ticket .ticket__number` | time-sheet, ticket |  |
| `.time-sheet__row > .alert` | time-sheet, alert |  |
| `.time-sheet__action.button--danger` | time-sheet, button |  |
| `.entry-status .icon` | entry-status, icon |  |
| `.time-sheet__row > .alert` | time-sheet, alert | @media (max-width: 60rem) |

## 2. Selektoren auf native Zustände

Bei Base-UI-Komponenten setzt Base UI eigene `data-*`-Attribute (siehe
`node_modules/@base-ui/react/<komponente>/*DataAttributes.d.ts`). Diese Selektoren je Komponente
prüfen und umstellen. Bei nativen Elementen ohne Base UI (z. B. `:disabled` am Button) bleiben sie.

Anzahl: 23

| Selektor | Zustand | Media |
| --- | --- | --- |
| `[hidden]` | [hidden] |  |
| `.navigation__count[hidden]` | [hidden] |  |
| `.button:disabled` | :disabled |  |
| `.button:disabled:hover` | :disabled |  |
| `.button--primary:disabled` | :disabled |  |
| `.button--primary:disabled:hover` | :disabled |  |
| `.button--ghost:disabled` | :disabled |  |
| `.tabs__item[aria-selected=true]` | aria-selected (Tabs) |  |
| `.tabs__item[aria-selected=true]::after` | aria-selected (Tabs) |  |
| `.collapsible__summary::-webkit-details-marker` | details-Marker |  |
| `.collapsible[open] .collapsible__chevron` | [open] (details/dialog) |  |
| `.choice:has(.choice__input:checked)` | :checked (Radio/Checkbox) |  |
| `.input:disabled` | :disabled |  |
| `.textarea:disabled` | :disabled |  |
| `.select:disabled` | :disabled |  |
| `.segmented__input:checked + .segmented__label` | :checked (Radio/Checkbox) |  |
| `.segmented__option:hover .segmented__input:checked + .segmented__label` | :checked (Radio/Checkbox) |  |
| `.dialog::backdrop` | ::backdrop (natives dialog) |  |
| `.dialog[open]` | [open] (details/dialog) |  |
| `.menu__item:disabled` | :disabled |  |
| `.menu__item[aria-current=true]` | aria-current |  |
| `.picker .navigation__item[aria-current=true]` | aria-current |  |
| `.date-pager__current[aria-expanded=true]` | aria-expanded (Trigger) |  |
