# Prototypen

Hier die drei HTML-Prototypen aus dem Design ablegen:

- `ticket-access.html` (im Design „Ticket Access Entwurf.html“)
- `timesheet.html`
- `ticket-forge.html`

Jeder Prototyp hat eine Komponentenseite unter „Components“.

## Hinweise

- Die Prototypen binden DM Sans als Base64 ein und enthalten das CSS im `<style>`-Block. Beides
  nicht in die Anwendung übernehmen.
- Das JavaScript enthält Workarounds für Vorschau-Rahmen (Formular-Absenden abfangen,
  `history.pushState` in `try`). Nicht übernehmen, siehe `../migration-notes.md`.
- Vor der Umsetzung das `<style>` jedes Prototyps mit `../reference/components.compiled.css`
  vergleichen: Korrekturen, die nur im Prototyp stehen, zuerst in die Arbeitsliste aufnehmen.
