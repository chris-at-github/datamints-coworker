"use client";

import { ExternalLinkIcon, StarIcon } from "lucide-react";
import { Button } from "@/components/Button";
import { Option } from "@/components/OptionList/OptionList";
import { Ticket } from "@/components/Ticket/Ticket";
import { TicketNumber } from "@/components/Ticket/TicketNumber";
import { ticketTypeAbbreviation } from "@/components/TicketBadge/TicketBadge";
import { useTicketUrl } from "@/modules/Timesheet/TicketLinks";
import { OPTION_ATTRIBUTE } from "./PickerPopup";
import type { TicketRow } from "./tickets";

export type TicketOptionFavorite = {
  isFavorite: boolean;
  // True while the change is saved, so it cannot be sent twice.
  isPending: boolean;
  onToggle: () => void;
};

export type TicketOptionProps = {
  row: TicketRow;
  onPick: (row: TicketRow) => void;
  isCurrent?: boolean;
  favorite?: TicketOptionFavorite;
};

// The same in every list: the ticket without links, its stage or booking, the star and the link to Odoo.
export function TicketOption({ row, onPick, isCurrent, favorite }: TicketOptionProps) {
  const url = useTicketUrl(row);
  const name = `${ticketTypeAbbreviation(row.type)} ${row.number}`;

  return (
    <Option
      {...{ [OPTION_ATTRIBUTE]: "" }}
      isCurrent={isCurrent}
      onClick={() => onPick(row)}
      state={row.info || undefined}
      actions={
        <>
          {favorite && (
            <Button.Icon
              icon={StarIcon}
              isIconFilled={favorite.isFavorite}
              variant="ghost"
              size="small"
              aria-pressed={favorite.isFavorite}
              aria-label={`Favorite ${name}`}
              data-tooltip={favorite.isFavorite ? "Remove from favorites" : "Add to favorites"}
              data-tooltip-align="end"
              disabled={favorite.isPending}
              onClick={favorite.onToggle}
            />
          )}
          {url && (
            <Button.IconLink
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              icon={ExternalLinkIcon}
              variant="ghost"
              size="small"
              aria-label={`Open ${name} in Odoo (new tab)`}
              data-tooltip="Open in Odoo"
              data-tooltip-align="end"
            />
          )}
        </>
      }
    >
      <Ticket
        type={row.type}
        size="small"
        isInline
        title={row.title}
        titleLang="de"
        number={<TicketNumber number={row.number} />}
        project={row.context || undefined}
      />
    </Option>
  );
}
