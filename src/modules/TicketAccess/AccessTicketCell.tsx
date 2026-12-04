import { InfoIcon, RotateCcwIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon/Icon";
import { Tag } from "@/components/Tag/Tag";
import { Ticket, type TicketSize } from "@/components/Ticket/Ticket";
import { TicketNumber } from "@/components/Ticket/TicketNumber";
import type { TicketUrlTemplates } from "@/lib/odoo";
import type { TicketType } from "@/modules/Timesheet/entries";
import { type TicketAccess, TYPE_ABBREVIATIONS } from "./access";

type TicketData = { type: TicketType; odooId: number; number: string; title: string; context: string };

// The released ticket, or the only candidate of a pending request; null for an ambiguous number.
export const ticketOf = (access: TicketAccess): TicketData | null =>
  access.ticket ?? (access.candidates.length === 1 ? access.candidates[0] : null);

const ticketUrl = (templates: TicketUrlTemplates, ticket: Pick<TicketData, "type" | "odooId">) =>
  templates[ticket.type]?.replaceAll("{id}", String(ticket.odooId));

export type AccessTicketCellProps = {
  access: TicketAccess;
  templates: TicketUrlTemplates;
  size?: TicketSize;
  // Link of the title, e.g. the detail page; the large variant has its title as <h1>.
  href?: string;
  activity?: ReactNode;
  // Extra meta items, e.g. tags.
  meta?: ReactNode[];
  // A pending request for a ticket whose release was revoked before.
  isAskedAgain?: boolean;
  isMuted?: boolean;
};

// The ticket of a release in the ticket cell: badge, title, number (to Odoo) | project,
// then the parent task in Odoo. An ambiguous number shows the requested number instead.
export function AccessTicketCell({ access, templates, size, href, activity, meta = [], isAskedAgain, isMuted }: AccessTicketCellProps) {
  const ticket = ticketOf(access);
  const titleAs = size === "large" ? "h1" : "span";

  if (!ticket) {
    const note =
      access.status === "pending" ? (
        <>
          <Icon icon={InfoIcon} attention />
          Matches {access.candidates.length} tickets in Odoo. {size === "large" ? "Choose the right one to grant." : "Choose one."}
        </>
      ) : (
        "Ambiguous request"
      );

    return (
      <Ticket
        title={access.requestedNumber}
        href={access.status === "pending" ? href : undefined}
        titleAs={titleAs}
        size={size}
        activity={activity}
        meta={[note, ...meta]}
        isMuted={isMuted}
      />
    );
  }

  const abbreviation = TYPE_ABBREVIATIONS[ticket.type];
  const parent = access.parentTicket;

  return (
    <Ticket
      type={ticket.type}
      title={ticket.title}
      titleLang="de"
      href={href}
      titleAs={titleAs}
      size={size}
      number={
        <TicketNumber
          number={ticket.number}
          href={ticketUrl(templates, ticket)}
          label={`Open ${abbreviation} ${ticket.number} in Odoo (new tab)`}
        />
      }
      project={ticket.context || undefined}
      activity={activity}
      meta={[
        ...(isAskedAgain
          ? [
              <Tag key="asked-again" variant="quiet" icon={RotateCcwIcon}>
                Asked again, revoked earlier
              </Tag>,
            ]
          : []),
        ...meta,
        ...(parent ? [`Subtask of ${parent.title} ${parent.number}`] : []),
      ]}
      isMuted={isMuted}
    />
  );
}
