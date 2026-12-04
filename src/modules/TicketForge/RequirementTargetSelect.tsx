"use client";

import { useState } from "react";
import { Dialog } from "@/components/Dialog";
import { Tag } from "@/components/Tag/Tag";
import { ticketTypeAbbreviation } from "@/components/TicketBadge/TicketBadge";
import { TicketSelect, TicketSelectField } from "@/components/TicketSelect/TicketSelect";
import { GroupPickerPopup } from "@/modules/TicketPicker/GroupPanel";
import { TicketPickerPopup } from "@/modules/TicketPicker/TicketPicker";
import type { TicketGroupRow } from "@/modules/TicketPicker/tickets";
import type { Ticket } from "@/modules/Timesheet/entries";
import { useGroupUrl, useTicketUrl } from "@/modules/Timesheet/TicketLinks";
import type { RequirementTargetGroup } from "./requirements";

const GROUP_LABELS = { helpdesk: "Helpdesk team", project: "Project" } as const;

export type GroupSelectProps = {
  group: RequirementTargetGroup | null;
  onChoose: (group: TicketGroupRow) => void;
  // Id of the field label, for aria-labelledby.
  labelId: string;
  disabled?: boolean;
};

// The team or project of a new ticket; opens the choice of teams and projects.
export function GroupSelect({ group, onChoose, labelId, disabled }: GroupSelectProps) {
  const [open, setOpen] = useState(false);
  const url = useGroupUrl(group);
  const id = `${labelId}-select`;

  function choose(chosen: TicketGroupRow) {
    setOpen(false);
    onChoose(chosen);
  }

  return (
    <TicketSelectField
      odooHref={url ?? undefined}
      odooLabel={group ? `Open ${GROUP_LABELS[group.type]} ${group.name} in Odoo (new tab)` : undefined}
    >
      <Dialog open={open} onOpenChange={setOpen}>
        <Dialog.Trigger
          disabled={disabled}
          render={
            <TicketSelect
              id={id}
              aria-labelledby={`${labelId} ${id}`}
              tag={
                group && (
                  <Tag variant="quiet">{GROUP_LABELS[group.type]}</Tag>
                )
              }
              title={group?.name}
              context={group?.customer || undefined}
              placeholder="Choose a helpdesk team or a project"
            />
          }
        />
        <GroupPickerPopup initialType={group?.type} onChoose={choose} />
      </Dialog>
    </TicketSelectField>
  );
}

export type TicketChoiceProps = {
  ticket: Ticket | null;
  onChoose: (ticket: Ticket | null) => void;
  labelId: string;
  disabled?: boolean;
};

// An existing ticket as target; opens the ticket picker.
export function TicketChoice({ ticket, onChoose, labelId, disabled }: TicketChoiceProps) {
  const [open, setOpen] = useState(false);
  const url = useTicketUrl(ticket);
  const id = `${labelId}-select`;

  function choose(chosen: Ticket | null) {
    setOpen(false);
    onChoose(chosen);
  }

  return (
    <TicketSelectField
      odooHref={url ?? undefined}
      odooLabel={ticket ? `Open ${ticketTypeAbbreviation(ticket.type)} ${ticket.number} in Odoo (new tab)` : undefined}
    >
      <Dialog open={open} onOpenChange={setOpen}>
        <Dialog.Trigger
          disabled={disabled}
          render={
            <TicketSelect
              id={id}
              aria-labelledby={`${labelId} ${id}`}
              ticketType={ticket?.type}
              number={ticket?.number}
              title={ticket?.title}
              context={ticket?.context || undefined}
            />
          }
        />
        <TicketPickerPopup ticket={ticket} onSelect={choose} />
      </Dialog>
    </TicketSelectField>
  );
}
