# Customer Message Tone

## Context & Goal

Drafts of customer messages written by Claude Code by the rules in
`prompts/ticket-access/customer-message.md` read well, but follow a fixed
structure and explain more than the customer needs. In ticket 5212 the draft
listed every column of the Excel file, while the sent message kept only the
explanation of the column "Bestanden", which the customer needs to read the
file. The rules should make the messages sound more natural ("humanize")
without overdoing it, and limit explanations to what the customer needs to
follow the problem or the solution.

## Non-Goals

- Changes to the code, the MCP tools or the interface.
- A rule against hints or caveats in general: hints can help the customer;
  in 5212 the hint about the company assignment was only removed because the
  customer already knew it.
- A casual or chatty tone; the messages stay friendly and factual.
- Attachments on drafts (separate feature `customer-message-attachments`).

## Acceptance Criteria

1. The rules ask for natural, varied wording without a fixed scheme: no fixed
   order of sections, prose instead of lists where a sentence is enough, bold
   only as an exception, no stereotyped opening and closing sentences. The
   tone stays factual; the rules do not ask for phrases or small talk.
2. The rules ask to explain only what the customer needs to follow the
   problem or the solution: only what is new, changed or could be
   misunderstood; nothing known or self-explanatory is listed, e.g. not every
   column of a file.
3. The rules forbid dashes (– and —) in the text; a plain hyphen "-" or a
   different sentence is used instead.
4. An anonymized good/bad example based on 5212 is added only if the rules
   alone are not clear enough.
5. A new draft for 5212 by the new rules resembles the sent message; the
   draft is only stored after asking the user.

## Open Decisions

- **Rules only** (no code): the tone is a matter of the prompt; the tool
  `ticket_access_message_rules` already returns the file.
- **No example for now** (criterion 4): the rules name the 5212 case in one
  sentence (columns of a file); a full example would invite copying its
  wording, which works against varied messages.

## Checklist

- [x] Acceptance criteria agreed
- [x] Rules: natural wording without a fixed scheme
- [x] Rules: explain only what the customer needs
- [x] Rules: no dashes
- [x] Check with 5212 whether an example is needed; draft only after asking (no example needed; the user declined storing the draft)
- [x] Lint
