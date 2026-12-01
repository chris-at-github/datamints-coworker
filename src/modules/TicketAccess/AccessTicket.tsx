"use client";

import Link from "next/link";
import { TicketBadge } from "@/modules/TicketPicker/TicketBadge";
import type { Ticket } from "@/modules/Timesheet/entries";
import { useTicketUrl } from "@/modules/Timesheet/TicketLinks";
import type { AccessCandidate, TicketAccess } from "./access";
import styles from "./AccessTicket.module.css";

type TicketLineProps = {
  ticket: Pick<Ticket, "type" | "odooId" | "number" | "title">;
  // Link of the title, e.g. to the detail page of the release; plain text without it.
  href?: string;
  // Team or project, muted after the title.
  context?: string;
};

// Badge, number (to Odoo, new tab) and title of one ticket.
function TicketLine({ ticket, href, context }: TicketLineProps) {
  const url = useTicketUrl(ticket);

  return (
    <span className={styles["access-ticket__line"]}>
      <TicketBadge type={ticket.type} />
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${ticket.number} in Odoo (new tab)`}>
          {ticket.number}
        </a>
      ) : (
        <span>{ticket.number}</span>
      )}
      {/* Wraps in its own column, so badge and number stay on the first line. */}
      <span className={styles["access-ticket__title"]}>
        {href ? <Link href={href}>{ticket.title}</Link> : ticket.title}
        {context && <span className={styles["access-ticket__context"]}>{context}</span>}
      </span>
    </span>
  );
}

function CandidateLine({ candidate }: { candidate: AccessCandidate }) {
  return (
    <li>
      <TicketLine ticket={candidate} context={candidate.context} />
    </li>
  );
}

export type AccessTicketProps = {
  access: TicketAccess;
  // Links the title to the detail page; off on the detail page itself.
  linkToDetail?: boolean;
};

// The released ticket with its parent, or the requested number with the
// matching tickets while the request is pending.
export function AccessTicket({ access, linkToDetail = false }: AccessTicketProps) {
  const detailUrl = linkToDetail ? `/ticket-access/${access.id}` : undefined;

  if (!access.ticket) {
    return (
      <div className={styles["access-ticket"]}>
        <span>
          {detailUrl ? <Link href={detailUrl}>{access.requestedNumber}</Link> : access.requestedNumber}
          {access.candidates.length > 1 && (
            <span className={styles["access-ticket__context"]}>Ambiguous: choose the right ticket</span>
          )}
        </span>
        {access.candidates.length > 0 && (
          <ul className={styles["access-ticket__candidates"]}>
            {access.candidates.map((candidate) => (
              <CandidateLine key={`${candidate.type}-${candidate.odooId}`} candidate={candidate} />
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className={styles["access-ticket"]}>
      <TicketLine ticket={access.ticket} href={detailUrl} />
      {access.parentTicket && (
        <span className={styles["access-ticket__parent"]}>
          Subtask of <TicketLine ticket={access.parentTicket} />
        </span>
      )}
      {access.parent && (
        <span className={styles["access-ticket__parent"]}>
          Created by Claude Code below <Link href={`/ticket-access/${access.parent.id}`}>its parent release</Link>
        </span>
      )}
    </div>
  );
}
