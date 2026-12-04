"use client";

import { useState } from "react";
import { Dialog } from "@/components/Dialog";
import { TicketNumber } from "@/components/Ticket/TicketNumber";
import { ticketTypeAbbreviation } from "@/components/TicketBadge/TicketBadge";
import { TicketSelect } from "@/components/TicketSelect/TicketSelect";
import { TicketPickerPopup } from "@/modules/TicketPicker/TicketPicker";
import type { Ticket } from "./entries";
import { useTicketUrl } from "./TicketLinks";
import styles from "./TimeSheet.module.css";

export type TicketCellProps = {
  ticket: Ticket | null;
  onSave: (ticket: Ticket | null) => void;
  rowNumber: number;
};

// The ticket of a row: badge and number, the title below; opens the Ticket Picker.
export function TicketCell({ ticket, onSave, rowNumber }: TicketCellProps) {
  const [open, setOpen] = useState(false);
  const url = useTicketUrl(ticket);
  const name = ticket ? `${ticketTypeAbbreviation(ticket.type)} ${ticket.number}` : "";

  function handleSelect(selected: Ticket | null) {
    setOpen(false);
    onSave(selected);
  }

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <Dialog.Trigger
          render={
            <TicketSelect
              variant="cell"
              ticketType={ticket?.type}
              number={ticket?.number}
              title={ticket?.title}
              placeholder="Ticket"
              data-field="ticket"
              aria-label={
                ticket
                  ? `Ticket, row ${rowNumber}: ${name}, ${ticket.title}. Change ticket`
                  : `Ticket, row ${rowNumber}: none. Choose a ticket`
              }
              data-tooltip={ticket ? [ticket.title, ticket.context].filter(Boolean).join(" · ") : undefined}
            />
          }
        />
        <TicketPickerPopup ticket={ticket} onSelect={handleSelect} />
      </Dialog>
      {ticket && url && (
        <TicketNumber
          number={ticket.number}
          href={url}
          label={`Open ${name} in Odoo (new tab)`}
          tooltip="Open in Odoo"
          iconOnly
          className={styles["time-sheet__odoo-link"]}
        />
      )}
    </>
  );
}
