# Free Stage Choice After Sending

## Context & Goal

"Stage after sending" offers "Zur Abnahme" and "Warten auf Kundeninfo" only
where the ticket's team or project has stages with these names. Many projects
(e.g. the one of 7052) have neither, so only "Unchanged" is left. There the
user should be able to choose any open stage of the project or team.

## Non-Goals

- Free stages proposed by Claude Code; it keeps proposing `acceptance` or
  `waiting` only.
- Changing the completion for a freely chosen stage.
- Free stages where at least one of the known stages exists.

## Acceptance Criteria

1. If the team or project has neither "Zur Abnahme" nor "Warten auf
   Kundeninfo", "Stage after sending" offers besides "Unchanged" all stages
   of the team or project in Odoo's order, without folded stages
   ("Erledigt", "Storniert", "Archiv") and without the ticket's current stage.
   If the chosen stage is no longer offered (e.g. it became the current
   stage), the choice shows and uses "Unchanged"; it never switches to
   another stage.
2. A freely chosen stage leaves the completion unchanged.
3. The choice is stored with "Save" and applies in the send dialog; saving
   and sending check that the stage belongs to the team or project and is
   not folded.
4. The change after sending is logged as before; a failure does not fail the
   sending.
5. Claude Code still proposes only `acceptance` or `waiting`.
6. Tested on 7052 (project stages offered, chosen stage set after sending by
   the user) and 5218 (choice as before).
7. The guide `claude-code-mcp.md` is updated; lint passes.

## Open Decisions

Decided in the requirement analysis:

- **Only if both known stages are missing** (answer a).
- **No folded stages** (answer 2), **completion unchanged** (answer 3).
- **Fallback to "Unchanged"** if the stored stage is no longer offered.

Decided during the implementation:

- **Storage:** `stageAfterSending` holds `stage-<id>` for a free stage
  besides `unchanged`, `acceptance` and `waiting`; no migration needed.
- **Current stage as label** (user's suggestion after the tests): the
  "unchanged" choice shows the name of the ticket's current stage instead of
  "Unchanged" (falls back to "Unchanged" if the stage is unknown); its value
  stays `unchanged`. The send dialog reloads the stages with recipients and
  attachments.
- **The current stage is never offered** (user's decision after the tests),
  also not a known one: "Zur Abnahme" next to the current "Zur Abnahme"
  would only raise the completion. Any stored choice that is not offered
  falls back to the current stage. Claude Code may still propose a known
  stage that is the current one, since writing the draft moves the ticket to
  "In Bearbeitung" first.
- **Options with labels:** the stages route answers value and label, since
  free stages carry their Odoo names.

## Checklist

- [x] Acceptance criteria agreed
- [x] Stage options with free stages; apply a free stage after sending
- [x] Routes and tool: validate free stages; Claude Code keeps the known ones
- [x] Panel and dialog: labels from the options, fallback to "Unchanged"
- [x] Guide
- [x] Tests on 7052 and 5218 (7052: project stages offered, "Sonstiges" set after sending by the user; 5218: known stages only)
- [x] Lint and check all routes
