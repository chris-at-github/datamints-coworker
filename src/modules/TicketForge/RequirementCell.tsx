import { BotIcon, InfoIcon, RefreshCcwIcon } from "lucide-react";
import { Tag } from "@/components/Tag/Tag";
import { Ticket, type TicketSize } from "@/components/Ticket/Ticket";
import { TicketNumber } from "@/components/Ticket/TicketNumber";
import { ticketTypeAbbreviation } from "@/components/TicketBadge/TicketBadge";
import { Time } from "@/components/Time/Time";
import type { TicketUrlTemplates } from "@/lib/odoo";
import type { Ticket as OdooTicket } from "@/modules/Timesheet/entries";
import { stateOf } from "./requirement-groups";
import { countOpenQuestions, getDisplayTitle, type Requirement } from "./requirements";

const ticketUrl = (templates: TicketUrlTemplates, ticket: OdooTicket) =>
  templates[ticket.type]?.replaceAll("{id}", String(ticket.odooId));

// The linked ticket's number, which opens Odoo in a new tab.
export function RequirementTicketNumber({ ticket, templates }: { ticket: OdooTicket; templates: TicketUrlTemplates }) {
  return (
    <TicketNumber
      number={ticket.number}
      href={ticketUrl(templates, ticket)}
      label={`Open ${ticketTypeAbbreviation(ticket.type)} ${ticket.number} in Odoo (new tab)`}
    />
  );
}

export type RequirementCellProps = {
  requirement: Requirement;
  templates: TicketUrlTemplates;
  size?: TicketSize;
  // Link of the title; the large variant has its title as <h1>.
  href?: string;
  // A list row also shows the target, activity and tags; the detail page only title and linked ticket.
  isListRow?: boolean;
};

// A requirement in the ticket cell: the linked Odoo ticket's badge and number, else its target.
export function RequirementCell({ requirement, templates, size, href, isListRow }: RequirementCellProps) {
  const { ticket, targetGroup } = requirement;
  const state = stateOf(requirement);
  const isLinked = requirement.transferred !== null && ticket !== null;
  // Transferred ones show the time of the transfer, all others their last change.
  const activity =
    state === "transferred" && requirement.transferredAt
      ? { label: "Transferred", isoString: requirement.transferredAt }
      : { label: "Changed", isoString: requirement.updatedAt };

  let number = null;
  let project = null;

  if (isLinked) {
    number = <RequirementTicketNumber ticket={ticket} templates={templates} />;
    project = ticket.context || null;
  } else if (isListRow && targetGroup) {
    number = <span>New ticket</span>;
    project = targetGroup.name;
  } else if (isListRow && ticket) {
    number = (
      <span>
        Into {ticketTypeAbbreviation(ticket.type)} {ticket.number}
      </span>
    );
  } else if (isListRow) {
    number = <span>No Odoo target yet</span>;
  }

  const openQuestions = countOpenQuestions(requirement.description);
  const meta = isListRow
    ? [
        state === "draft" && (
          <Tag key="state" variant="quiet">
            Draft
          </Tag>
        ),
        state === "prepared" && (
          <Tag key="state" variant="quiet">
            Prepared
          </Tag>
        ),
        state === "changed" && (
          <Tag key="state" icon={RefreshCcwIcon}>
            Changed since the transfer
          </Tag>
        ),
        requirement.source === "claude-code" && (
          <Tag key="source" variant="quiet" icon={BotIcon}>
            Claude Code
          </Tag>
        ),
        openQuestions > 0 && state !== "transferred" && (
          <Tag key="questions" variant="quiet" icon={InfoIcon}>
            {openQuestions} open question{openQuestions === 1 ? "" : "s"}
          </Tag>
        ),
      ].filter(Boolean)
    : [];

  return (
    <Ticket
      type={isLinked ? ticket.type : undefined}
      title={getDisplayTitle(requirement)}
      titleLang="de"
      href={href}
      titleAs={size === "large" ? "h1" : "span"}
      size={size}
      number={number}
      project={project}
      activity={
        isListRow && (
          <>
            {activity.label} <Time isoString={activity.isoString} format="relative" />
          </>
        )
      }
      // The prototype puts all tags into one meta item.
      meta={meta.length > 0 ? [<>{meta}</>] : undefined}
      isMuted={isListRow && state === "transferred"}
    />
  );
}
