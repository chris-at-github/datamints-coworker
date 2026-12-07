# Compact Ticket Notes

## Context & Goal

Internal notes written through Ticket Access (e.g. the status note on ticket 5223) are too long; colleagues only skim them. The rules for notes (`prompts/ticket-access/comment.md`) and for the internal description of subtasks (`prompts/ticket-access/subtask.md`) shall produce compact, human-sounding text, borrowing the tone rules of `prompts/ticket-access/customer-message.md`.

## Non-Goals

- No new tool for the internal description of helpdesk tickets or project tasks.
- No change to the customer message rules.
- No code change; only the rule prompts.
- The existing note on 5223 stays (notes cannot be edited or deleted through the Co-Worker).

## Acceptance Criteria

- The user confirms that the status note on 5223 is fine.

## Open Decisions

- **Technical findings stay in the note, but short.** Paths, commits and line numbers only on explicit request; this keeps notes skimmable without a new tool for the internal description.
- **Fixed labels only for "Offen" and "Umsetzungshinweise".** They are what the user scans for; everything else is free text without a fixed scheme. Bold only in longer notes; short notes are readable without it.
- **"Offen" only for what the stage and the last customer message do not show.** A question to the customer is not repeated; if the implementation depends on the answer, the Umsetzungshinweise label says so. A separate "current status" section was dropped: the Odoo stage already shows it and a note would go stale.
- **"Umsetzungshinweise" instead of "Schritte bei Freigabe".** "Freigabe" is already used for ticket releases in the Co-Worker.
- **"Erkenntnisse" only when useful,** at the end and without repeating the Umsetzungshinweise.
- **Release steps (deploy, cache, test) are left out of the first note.** When the user reports the work as done or asks what to watch for when publishing, Claude names the steps in the session and proposes a second note with what is done and how to test it. The reminder lives in `comment.md`, which Claude reads before that note.
- **Tone rules from the customer message:** natural text instead of lists where one or two sentences do, no dashes (– or —).

## Checklist

- [x] Rewrite `prompts/ticket-access/comment.md` (compact, labels, order, release steps on completion, tone)
- [x] Adapt the internal description section and tone of `prompts/ticket-access/subtask.md`
- [x] Lint and commit
- [x] Post a new compact status note on 5223
- [x] User confirms the note; archive this plan
