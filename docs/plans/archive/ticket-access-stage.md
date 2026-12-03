# Ticket Access Stage and Progress

## Context & Goal

When Claude Code works on a released ticket, the ticket in Odoo should show
it: it moves to the stage "In Bearbeitung" and its completion goes to 10 %.
When the user sends a customer message, the ticket can move on to "Zur
Abnahme" (90 %) or "Warten auf Kundeninfo". This is mainly for helpdesk
tickets; project tasks get the same where their project has these stages.

## Non-Goals

- Guessing from the content whether a ticket is done or published; the user
  chooses the stage after sending.
- Changing the parent task when a subtask is worked on.
- Synonyms of stage names (e.g. "Bearbeitung", "Abnahme").
- Lowering the completion or leaving "Erledigt", "Storniert", "Archiv" or
  other later stages.
- The computed field `progress` of project tasks (read-only, from hours).

## Acceptance Criteria

1. When Claude Code writes to a released ticket (internal note or customer
   message draft), the Co-Worker moves the ticket to the stage
   "In Bearbeitung" of its team or project if the ticket is in an early stage
   (before "In Bearbeitung" in the order of stages, e.g. "Neu", "Neu ohne
   Mail", "Zeitschätzung …") or in "Warten auf Kundeninfo" / "Zur Abnahme".
   Folded stages ("Erledigt", "Storniert", "Archiv") and all other stages are
   never left.
2. The completion (`completion_percentage`) is set to 10 % if lower; a higher
   value stays.
3. Applies to helpdesk tickets, project tasks and subtasks, each only to the
   ticket itself; a subtask does not change its parent. Creating a subtask is
   no write to the parent; the new subtask starts in its project's default
   stage.
4. Stages are found by name, ignoring case and emojis ("🔵 In Bearbeitung"
   matches, "Bearbeitung" does not), only among the stages of the ticket's
   team or project. Without the stage nothing changes, not even the
   completion; Claude Code gets a hint and the log an entry.
5. The send dialog offers "Stage after sending": unchanged, "Zur Abnahme"
   (completion to 90 % if lower) or "Warten auf Kundeninfo" (completion
   unchanged); only stages that exist for the ticket are offered. The stage
   changes after the message is sent.
6. Claude Code can propose the stage with the draft (`stageAfterSending`);
   the user changes it in the panel and the dialog. The rules say when:
   "Zur Abnahme" for a message that reports a published implementation to
   test or accept; "Warten auf Kundeninfo" for questions without whose answer
   the work cannot go on.
7. A new draft always moves the ticket back from "Warten auf Kundeninfo" or
   "Zur Abnahme" to "In Bearbeitung"; an internal note only with
   `resumeWork: true`, which Claude Code sets after asking the user.
8. Every change is logged in the Co-Worker, e.g. "Neu ohne Mail →
   In Bearbeitung, 0 → 10 %". A failed change does not fail the note or the
   sending; it shows as a hint and in the log.
9. Tested on a new helpdesk ticket of the user (change from "Neu", none from
   "Erledigt", back from "Zur Abnahme", completion not lowered, stage after
   sending) and on 7052 (stages missing: no change, hint).
10. Server instructions, customer message rules and the guide
    `claude-code-mcp.md` are updated; lint passes.

## Open Decisions

Decided in the requirement analysis:

- **Trigger** (answer 1b): writes of Claude Code, not the release or reads.
- **Stage after sending** (answer 4): coupled to the customer message, so
  the user decides; rejected: an own tool or a heuristic.
- **Back to work** (answer 7): automatic for drafts, for notes only on
  request, so a note after "Warten auf Kundeninfo" does not undo the wait.
- **Missing stage** (answer 6a): no change at all.
- **Exact names** (answer 7a), no synonyms.

Verified in Odoo (reading only):

- `completion_percentage` ("Fertigstellungsgrad in Prozent", integer,
  writable) exists on helpdesk tickets and project tasks.
- Helpdesk stages belong to teams (`team_ids`), project stages to projects
  (`project_ids`); "🔵 In Bearbeitung", "Warten auf Kundeninfo" and "Zur
  Abnahme" exist for almost all teams. None of them has a mail template, and
  the helpdesk subtype "Phase geändert" is internal, so the customer gets no
  email on a change.

Decided during the implementation:

- **Log:** a new column `detail` on the log; the last column of the log
  table is now "Details" and shows the error or the detail. Logged are
  changes, missing stages and failures; a ticket that stays in its stage on
  purpose (e.g. "Erledigt") is not logged.
- **Early stages** are those before "In Bearbeitung" in Odoo's order
  (sequence, id) of the team's or project's stages; a stage of another team
  counts as none and stays.
- **Already "In Bearbeitung"** below 10 %: only the completion is raised.
- **A proposed stage that the ticket lacks** is refused by the tool; the
  dialog offers only existing stages and blocks sending with a missing one.
- **After sending** the stage change runs last; a failure is logged and does
  not fail the sending.

## Checklist

- [x] Acceptance criteria agreed
- [x] Odoo: read the stages of a ticket's team or project; find stages by name; write stage and completion
- [x] Stage logic: start work (early stages, resume), stage after sending; log entry and hint
- [x] Notes and drafts trigger the start of work; `resumeWork` on notes
- [x] Draft: `stageAfterSending` (migration, repository, tool, read output)
- [x] Routes: stage options, save and send with the stage
- [x] Panel and send dialog: "Stage after sending"
- [x] Log shows stage changes
- [x] Rules, server instructions and guide
- [x] Tests on the user's helpdesk ticket and 7052 (5218: start from "Neu ohne Mail", completion kept at 50, no change from "Erledigt", paused and resumed from "Zur Abnahme", draft from "Warten auf Kundeninfo", stage after sending confirmed by the user; 7052: missing stages refused and hinted)
- [x] Lint and check all routes
